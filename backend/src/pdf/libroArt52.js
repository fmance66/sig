// Libro de sueldos con layout fijo (art. 52 Ley 20.744): una hoja por recibo.
// Plantilla: frontend/docs/plantillas/Libro_Sueldos_art52_ICP_202612.pdf.
const React = require('react');
const { Page, View, Text } = require('@react-pdf/renderer');
const { money, fecha } = require('./disenoComun');
const { calcularCostoLaboral } = require('../services/costoLaboralLey27802');
const {
  PADDING_FILA, tabla, etiqueta, textoUnidad, domicilioEmpresa, nombreEmpleado, periodoRecibo, costoLaboralTotal,
} = require('./tablasPlantilla');

const h = React.createElement;

const s = {
  page: { fontFamily: 'Helvetica', fontSize: 7.5, paddingVertical: 36, paddingHorizontal: 36, color: '#111' },
  titulo: { fontSize: 11, fontWeight: 700, textAlign: 'center' },
  subtitulo: { fontSize: 8, textAlign: 'center', marginTop: 2, marginBottom: 4 },
  bloque: { marginBottom: 5 },
  firma: { width: 150, borderTopWidth: 0.75, borderColor: '#111', paddingTop: 3, textAlign: 'center' },
};

const JORNADA = { COMPLETA: 'Jornada completa', MEDIA: 'Media jornada', REDUCIDA: 'Jornada reducida' };

const capitalizar = t => (t ? t[0].toUpperCase() + t.slice(1).toLowerCase() : '');

function cargasDeFamilia(familiares) {
  const cantidad = p => familiares.filter(f => f.parentesco === p).length;
  const hijos = cantidad('HIJO');
  const otros = familiares.length - hijos - cantidad('CONYUGE') - cantidad('PRENATAL');
  return [
    cantidad('CONYUGE') && 'cónyuge',
    hijos && `${hijos} hijo${hijos === 1 ? '' : 's'}`,
    cantidad('PRENATAL') && 'prenatal',
    otros && `${otros} otro${otros === 1 ? '' : 's'}`,
  ].filter(Boolean).join(', ');
}

// La base imponible no se guarda: se deduce del aporte realmente descontado (importe ÷
// alícuota), así refleja el tope si se aplicó. Por el redondeo a centavos puede quedar a
// centavos del total liquidado: en ese caso vale el total.
function baseDeAporte(aportes, totalLiquidado) {
  const bases = aportes
    .filter(c => c.simbolo_unidad === '%' && Number(c.unidad) > 0)
    .map(c => Number(c.importe) / (Number(c.unidad) / 100));
  if (!bases.length) return 0;
  const base = Math.max(...bases);
  return Math.abs(base - totalLiquidado) < 1 ? totalLiquidado : base;
}

function basesImponibles(recibo, conceptos, categoriaPorConcepto) {
  const descuentos = conceptos.filter(c => c.columna === 'DESCUENTO');
  const deCategoria = cat => descuentos.filter(c => categoriaPorConcepto[c.concepto] === cat);
  const remunerativo = Number(recibo.remunerativo) || 0;
  // El redondeo no integra ninguna base.
  const noRemunerativo = conceptos
    .filter(c => c.columna === 'NO_REMUNERATIVO' && !/^redondeo/i.test(c.concepto_desc || ''))
    .reduce((suma, c) => suma + Number(c.importe), 0);

  // Hay empresas que descuentan obra social y sindicato sobre lo no remunerativo en un concepto
  // aparte ("Aporte O.S y sindical s/ No remunerativo") y otras que usan una sola base conjunta.
  const esSobreNoRem = c => /s\/\s*no\s*rem/i.test(c.concepto_desc || '');
  const osYSindicato = [...deCategoria('obraSocial'), ...deCategoria('sindical')].filter(c => !esSobreNoRem(c));
  const aparte = descuentos.filter(esSobreNoRem);
  const principal = baseDeAporte(osYSindicato, aparte.length ? remunerativo : remunerativo + noRemunerativo);
  return {
    sipa: baseDeAporte(deCategoria('seguridadSocial'), remunerativo),
    osYSindicato: principal + baseDeAporte(aparte, noRemunerativo),
  };
}

function paginaLibro({ recibo, conceptos, familiares, categoriaPorConcepto }, key) {
  const filas = conceptos.filter(c => ['REMUNERATIVO', 'NO_REMUNERATIVO', 'DESCUENTO'].includes(c.columna));
  const contribuciones = conceptos.filter(c => c.columna === 'CONTRIBUCION');
  const bases = basesImponibles(recibo, conceptos, categoriaPorConcepto);
  // Con muchos conceptos se achican las filas para no pasar a una segunda hoja.
  const padding = filas.length + contribuciones.length > 28 ? 1.3 : PADDING_FILA;
  const base = v => (v ? money(v) : '—');
  const subtitulo = [
    `Período ${periodoRecibo(recibo)}`,
    `Liquidación N° ${recibo.numero}${recibo.liq_descripcion ? `: ${recibo.liq_descripcion}` : ''}`,
    `Fecha de pago: ${fecha(recibo.fecha_pago || recibo.liq_fecha_pago) || '—'}`,
  ].join(' – ');

  return h(Page, { key, size: 'A4', style: s.page },
    h(View, { fixed: true },
      h(Text, { style: s.titulo }, 'LIBRO ESPECIAL DE SUELDOS Y JORNALES – ART. 52 LEY 20.744'),
      h(Text, {
        style: s.subtitulo,
        render: ({ pageNumber }) => `${subtitulo} – Hoja N° ${String(pageNumber).padStart(3, '0')}`,
      })),

    tabla([{}, { ancho: 175 }], [
      { celdas: [etiqueta('Empleador', recibo.empresa_razon_social), etiqueta('CUIT', recibo.empresa_cuit)] },
      { celdas: [etiqueta('Domicilio', domicilioEmpresa(recibo)), etiqueta('Período', periodoRecibo(recibo))] },
    ], { estilo: s.bloque }),

    tabla([{ ancho: 172 }, {}, { ancho: 160 }], [
      { celdas: [etiqueta('Legajo', recibo.legajo), etiqueta('Apellido y nombres', nombreEmpleado(recibo)), etiqueta('CUIL', recibo.cuil)] },
      {
        celdas: [
          etiqueta('Estado civil', capitalizar(recibo.estado_civil)),
          etiqueta('Fecha de ingreso', fecha(recibo.fecha_ingreso)),
          etiqueta('Fecha de egreso', fecha(recibo.fecha_egreso) || '—'),
        ],
      },
      {
        celdas: [
          etiqueta('Convenio', recibo.convenio_desc || recibo.convenio),
          etiqueta('Categoría', [recibo.categoria_desc || recibo.categoria, recibo.tarea].filter(Boolean).join(' – ')),
          etiqueta('Modalidad', JORNADA[recibo.jornada]),
        ],
      },
      {
        celdas: [
          etiqueta('Obra social', recibo.obra_social_desc),
          etiqueta('Cargas de familia (asig. fam.)', cargasDeFamilia(familiares)),
          etiqueta('Forma de pago', 'acreditación en cuenta'),
        ],
      },
    ], { estilo: s.bloque }),

    tabla([
      { ancho: 36 }, {}, { ancho: 55, alinear: 'right' }, { ancho: 74, alinear: 'right' },
      { ancho: 74, alinear: 'right' }, { ancho: 68, alinear: 'right' },
    ], [
      { celdas: ['Cód.', 'Concepto', 'Cantidad', 'Remunerativo', 'No remunerativo', 'Descuentos'], destacada: true },
      ...filas.map(c => ({
        celdas: [
          c.concepto, c.concepto_desc, textoUnidad(c),
          ...['REMUNERATIVO', 'NO_REMUNERATIVO', 'DESCUENTO'].map(col => (c.columna === col ? money(c.importe) : '')),
        ],
      })),
      { celdas: ['', 'Totales', '', money(recibo.remunerativo), money(recibo.no_remunerativo), money(recibo.descuento)], destacada: true },
      { celdas: ['', 'NETO PERCIBIDO', '', '', '', money(recibo.sueldo_neto)], destacada: true },
    ], { estilo: s.bloque, padding }),

    tabla([{}, { ancho: 95, alinear: 'right' }], [
      { celdas: ['Contribuciones patronales', 'Importe'], destacada: true },
      ...contribuciones.map(c => ({ celdas: [c.concepto_desc, money(c.importe)] })),
      { celdas: ['Total contribuciones', money(recibo.contribucion)], destacada: true },
    ], { estilo: s.bloque, padding }),

    h(View, { wrap: false },
      tabla([{ negrita: true }, { alinear: 'right' }, { negrita: true }, { alinear: 'right' }], [
        { celdas: ['Remuneración bruta', money(recibo.sueldo_bruto), 'Base aportes y contrib. SIPA', base(bases.sipa)] },
        { celdas: ['Base OS y sindicato', base(bases.osYSindicato), 'Costo laboral total', money(costoLaboralTotal(recibo))] },
      ]),
      h(View, { style: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 34 } },
        h(Text, { style: s.firma }, 'Firma y aclaración del empleador'),
        h(Text, { style: s.firma }, 'Sello rúbrica autoridad de aplicación'))));
}

// bundles: [{ recibo, conceptos, familiares }]. Devuelve los <Page> sin <Document>.
async function paginasLibro(bundles) {
  const datos = await Promise.all(bundles.map(async b => {
    const { categoriaPorConcepto } = await calcularCostoLaboral(b.recibo.periodo, b.recibo.empleado, b.recibo.numero);
    return { ...b, categoriaPorConcepto };
  }));
  return datos.map((d, i) => paginaLibro(d, `art52_${i}`));
}

module.exports = { paginasLibro };
