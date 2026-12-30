// Recibo conforme al art. 140 LCT (texto Ley 27.802) y al Decreto 407/2026. A diferencia
// de reciboInterprete.js (cajas x/y configurables por empresa), es un layout fijo.
// Plantilla: frontend/docs/plantillas/Recibo_122026_Sarria_formato_Ley27802.pdf, con el
// encabezado de la empresa (razón social y logo) arriba.
const React = require('react');
const { Page, View, Text, Image, Svg, Path } = require('@react-pdf/renderer');
const { money, fecha, logoDataUri } = require('./disenoComun');
const { enterosEnLetras, antiguedadEnLetras } = require('./numeroALetras');
const { calcularCostoLaboral } = require('../services/costoLaboralLey27802');
const {
  PADDING_FILA, tabla, etiqueta, textoUnidad, domicilioEmpresa, nombreEmpleado, periodoRecibo, costoLaboralTotal,
} = require('./tablasPlantilla');

const h = React.createElement;

const AZUL = '#1f3a5f';
const COLOR_TORTA = { neto: '#2e7d5b', aportes: '#e0a030', contribuciones: AZUL };

const s = {
  page: { fontFamily: 'Helvetica', fontSize: 7.5, paddingVertical: 20, paddingHorizontal: 34, color: '#111' },
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  tituloEmpresa: { fontSize: 17, fontWeight: 700, marginBottom: 3 },
  logo: { width: 110, height: 52, objectFit: 'contain', objectPosition: 'right' },
  titulo: { fontSize: 12, fontWeight: 700 },
  // El margen negativo la acerca al título: el logo es más alto que los dos renglones.
  subtitulo: { fontSize: 6.5, color: '#666', marginTop: -8, marginBottom: 2 },
  barra: {
    backgroundColor: AZUL, color: '#fff', fontSize: 9, fontWeight: 700,
    paddingVertical: 3, paddingHorizontal: 6, marginTop: 5,
  },
  datos: { borderWidth: 0.75, borderTopWidth: 0, borderColor: '#b4bfce', paddingVertical: 2 },
  filaDatos: { flexDirection: 'row', paddingVertical: 1.2 },
};

function barra(texto) {
  return h(View, { style: s.barra, minPresenceAhead: 40 }, h(Text, null, texto));
}

function filaDatos(...pares) {
  const anchos = ['43%', '30%', '27%'];
  return h(View, { style: s.filaDatos }, ...pares.map(([titulo, valor], i) =>
    h(View, { key: i, style: { width: anchos[i], paddingHorizontal: 6 } }, etiqueta(titulo, valor))));
}

function sonPesos(monto) {
  const total = Math.round(Math.abs(Number(monto) || 0) * 100);
  const enteros = enterosEnLetras(Math.floor(total / 100)).toLowerCase();
  const centavos = total % 100;
  return `${enteros} con ${enterosEnLetras(centavos).toLowerCase()} centavo${centavos === 1 ? '' : 's'}.`;
}

// Ángulos en radianes, 0 = 12 en punto, sentido horario.
function porcionPath(cx, cy, r, desde, hasta) {
  const x1 = cx + r * Math.sin(desde), y1 = cy - r * Math.cos(desde);
  const x2 = cx + r * Math.sin(hasta), y2 = cy - r * Math.cos(hasta);
  return `M ${cx},${cy} L ${x1},${y1} A ${r},${r} 0 ${hasta - desde > Math.PI ? 1 : 0} 1 ${x2},${y2} Z`;
}

function composicionCosto(recibo) {
  const porciones = [
    { label: 'Neto al trabajador', valor: Number(recibo.sueldo_neto) || 0, color: COLOR_TORTA.neto },
    { label: 'Aportes del trabajador', valor: Number(recibo.descuento) || 0, color: COLOR_TORTA.aportes },
    { label: 'Contribuciones patronales', valor: Number(recibo.contribucion) || 0, color: COLOR_TORTA.contribuciones },
  ].filter(p => p.valor > 0);
  const total = porciones.reduce((suma, p) => suma + p.valor, 0);
  let acumulado = 0;
  const porcentaje = v => ((v / total) * 100).toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return h(View, { style: { flexDirection: 'row', alignItems: 'center' } },
    h(Svg, { width: 80, height: 80, viewBox: '0 0 80 80' }, ...porciones.map((p, i) => {
      const desde = (acumulado / total) * 2 * Math.PI;
      acumulado += p.valor;
      // Una sola porción del 100% daría un arco de largo cero: se corta apenas antes.
      const hasta = Math.min((acumulado / total) * 2 * Math.PI, desde + 2 * Math.PI - 0.0001);
      return h(Path, { key: i, d: porcionPath(40, 40, 38, desde, hasta), fill: p.color, stroke: '#fff', strokeWidth: 0.75 });
    })),
    h(View, { style: { marginLeft: 12 } },
      h(Text, { style: { fontWeight: 700, marginBottom: 5 } }, 'Composición del costo laboral total'),
      ...porciones.map((p, i) => h(View, { key: i, style: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 } },
        h(View, { style: { width: 7, height: 7, backgroundColor: p.color, marginRight: 5 } }),
        h(Text, { style: { fontSize: 7 } }, `${p.label}: $ ${money(p.valor)} – ${porcentaje(p.valor)} %`)))));
}

// "Firma del empleado" en el original / "Firma del empleador" en el duplicado — misma
// convención que los diseños por empresa (ver reciboInterprete.js).
function bloqueFirma(recibo, copia) {
  const lugarYFecha = [recibo.liq_lugar_pago, fecha(recibo.fecha_pago || recibo.liq_fecha_pago)].filter(Boolean).join(' – ');
  return h(View, { style: { width: 180, alignItems: 'center' } },
    h(Text, { style: { fontSize: 6.5, textAlign: 'center' } }, etiqueta('Lugar y fecha de pago', lugarYFecha)),
    h(View, { style: { width: 160, marginTop: 38, borderTopWidth: 0.75, borderColor: '#111' } }),
    h(Text, { style: { fontSize: 6.5, marginTop: 2 } }, copia === 'ORIGINAL' ? 'Firma del empleado' : 'Firma del empleador'),
    h(Text, { style: { fontSize: 6.5, fontWeight: 700, color: '#666', marginTop: 3 } }, copia));
}

function destinoDescuento(c, categoria, recibo) {
  switch (categoria) {
    case 'seguridadSocial': return 'ARCA – Sistema Integrado Previsional Argentino';
    case 'inssjp': return 'PAMI';
    case 'obraSocial': return recibo.obra_social_desc || '';
    case 'sindical': return recibo.sindicato_desc || c.concepto_desc || '';
    default: return '';
  }
}

// Alto de fila ajustado a la cantidad de conceptos, para que el recibo entre en una hoja:
// de los 802 pt útiles, ALTO_FIJO los ocupa lo que no es fila de tabla.
const ALTO_FIJO = 385;
const FILAS_FIJAS = 9; // títulos y totales de las tres tablas
function paddingFila(cantidadConceptos) {
  const altoFila = (802 - ALTO_FIJO) / (cantidadConceptos + FILAS_FIJAS);
  return Math.min(PADDING_FILA, Math.max(0.5, (altoFila - 9.4) / 2));
}

function paginaRecibo({ recibo, conceptos, categoriaPorConcepto }, copia) {
  const haberes = conceptos.filter(c => c.columna === 'REMUNERATIVO' || c.columna === 'NO_REMUNERATIVO');
  const descuentos = conceptos.filter(c => c.columna === 'DESCUENTO');
  const contribuciones = conceptos.filter(c => c.columna === 'CONTRIBUCION');
  const padding = paddingFila(haberes.length + descuentos.length + contribuciones.length);
  const logoSrc = logoDataUri(recibo.empresa_logo);
  const costoTotal = costoLaboralTotal(recibo);
  const antiguedad = antiguedadEnLetras(
    recibo.fecha_antiguedad || recibo.fecha_ingreso, recibo.liq_fecha_hasta ? new Date(recibo.liq_fecha_hasta) : undefined
  );
  const tieneRifl = contribuciones.some(c => /\bRIFL\b/i.test(c.concepto_desc || '') && Number(c.importe));

  return h(Page, { size: 'A4', style: s.page },
    h(View, { style: s.encabezado },
      h(View, { style: { flex: 1 } },
        h(Text, { style: s.tituloEmpresa }, recibo.empresa_razon_social || ''),
        h(Text, { style: s.titulo }, `RECIBO DE HABERES – PERÍODO ${periodoRecibo(recibo)}`)),
      logoSrc && h(Image, { src: logoSrc, style: s.logo })),
    h(Text, { style: s.subtitulo }, 'Art. 140 LCT (texto Ley 27.802) y Decreto 407/2026'),

    barra('1. DATOS IDENTIFICATORIOS'),
    h(View, { style: s.datos },
      filaDatos(['Empleador', recibo.empresa_razon_social], ['CUIT', recibo.empresa_cuit], ['Domicilio', domicilioEmpresa(recibo)]),
      filaDatos(['Trabajador', nombreEmpleado(recibo)], ['CUIL', recibo.cuil], ['Legajo', recibo.legajo]),
      filaDatos(['Convenio', recibo.convenio_desc || recibo.convenio], ['Categoría', recibo.categoria_desc || recibo.categoria], ['Tarea', recibo.tarea]),
      filaDatos(
        ['Fecha de ingreso / antigüedad reconocida', [fecha(recibo.fecha_ingreso), antiguedad].filter(Boolean).join(' – ')],
        ['Período liquidado', periodoRecibo(recibo)],
        ['Forma de pago', 'acreditación en cuenta (CBU)']
      )),

    barra(`2. COSTO LABORAL TOTAL: $ ${money(costoTotal)}`),
    tabla([{}, { ancho: 95, alinear: 'right' }], [
      { celdas: ['Concepto', 'Importe $'], destacada: true },
      { celdas: ['Remuneración bruta (remunerativa + no remunerativa) – ver bloque 3', money(recibo.sueldo_bruto)] },
      { celdas: ['Contribuciones patronales', money(recibo.contribucion)], destacada: true },
      ...contribuciones.map(c => ({ celdas: [c.concepto_desc, money(c.importe)] })),
      { celdas: ['COSTO LABORAL TOTAL', money(costoTotal)], destacada: true },
    ], { padding }),

    barra(`3. REMUNERACIÓN BRUTA: $ ${money(recibo.sueldo_bruto)}`),
    tabla([{ ancho: 36 }, {}, { ancho: 58 }, { ancho: 80, alinear: 'right' }, { ancho: 90, alinear: 'right' }], [
      { celdas: ['Cód.', 'Concepto', 'Unidad', 'Remunerativo $', 'No remunerativo $'], destacada: true },
      ...haberes.map(c => ({
        celdas: [
          c.concepto, c.concepto_desc, textoUnidad(c),
          c.columna === 'REMUNERATIVO' ? money(c.importe) : '',
          c.columna === 'NO_REMUNERATIVO' ? money(c.importe) : '',
        ],
      })),
      { celdas: ['', 'Totales', '', money(recibo.remunerativo), money(recibo.no_remunerativo)], destacada: true },
    ], { padding }),

    barra(`4. SALARIO NETO: $ ${money(recibo.sueldo_neto)}`),
    tabla([{ ancho: 36 }, {}, { ancho: 50 }, { ancho: 185 }, { ancho: 80, alinear: 'right' }], [
      { celdas: ['Cód.', 'Descuento (cuña fiscal y sindical)', 'Alícuota', 'Destino', 'Importe $'], destacada: true },
      ...descuentos.map(c => ({
        celdas: [
          c.concepto, c.concepto_desc, textoUnidad(c),
          destinoDescuento(c, categoriaPorConcepto[c.concepto], recibo), money(c.importe),
        ],
      })),
      { celdas: ['', 'Total descuentos', '', '', money(recibo.descuento)], destacada: true },
      { celdas: ['', 'Remuneración bruta', '', '', money(recibo.sueldo_bruto)] },
      { celdas: ['', 'SALARIO NETO', '', '', money(recibo.sueldo_neto)], destacada: true },
    ], { padding }),

    h(View, { wrap: false },
      h(View, { style: { paddingHorizontal: 6, marginTop: 4 } },
        etiqueta('Son pesos', sonPesos(recibo.sueldo_neto)),
        tieneRifl && h(Text, { style: { fontSize: 6.5, color: '#666', marginTop: 2 } },
          'Nota: la línea RIFL agrupa SIPA, INSSJP, Asignaciones Familiares y Fondo Nacional de Empleo a alícuota reducida.')),
      h(View, { style: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 } },
        composicionCosto(recibo),
        bloqueFirma(recibo, copia))));
}

// bundles: [{ recibo, conceptos }]. Devuelve los <Page> sin <Document> — pdfInformes.js los
// combina con los de otros motores. Cada recibo sale por duplicado (ORIGINAL + DUPLICADO),
// uno al lado del otro antes de pasar al siguiente empleado.
async function paginasRecibo(bundles) {
  const datos = await Promise.all(bundles.map(async ({ recibo, conceptos }) => {
    const { categoriaPorConcepto } = await calcularCostoLaboral(recibo.periodo, recibo.empleado, recibo.numero);
    return { recibo, conceptos, categoriaPorConcepto };
  }));
  return datos.flatMap(d => [paginaRecibo(d, 'ORIGINAL'), paginaRecibo(d, 'DUPLICADO')]);
}

module.exports = { paginasRecibo };
