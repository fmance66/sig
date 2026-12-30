// Formato común a los informes de Contabilidad e I.V.A. (libroDiario.js e informeTabular.js):
// medidas de la hoja, encabezado con los datos de la empresa y pie numerado.
// Plantillas: LIBRO DIARIO 2026.pdf y SUMAS Y SALDOS.pdf, en frontend/docs/plantillas.
const React = require('react');
const { Document, Page, View, Text } = require('@react-pdf/renderer');
const { fecha, money } = require('./disenoComun');

const h = React.createElement;

// Medidas en puntos, tomadas de las plantillas. Los márgenes superior e izquierdo son amplios
// a propósito: dejan lugar para la rúbrica y la encuadernación.
const HOJA_LIBRO = {
  ancho: 595.28, alto: 841.89, margen: { arriba: 114, abajo: 60, izquierda: 113.4, derecha: 56.8 }, encabezado: 92,
};
// Para los informes con más columnas de las que entran con esos márgenes.
const MARGEN_ANGOSTO = { arriba: 28, abajo: 40, izquierda: 30, derecha: 30 };
const HOJA_VERTICAL = { ancho: 595.28, alto: 841.89, margen: MARGEN_ANGOSTO, encabezado: 0 };
const HOJA_HORIZONTAL = { ancho: 841.89, alto: 595.28, margen: MARGEN_ANGOSTO, encabezado: 0, horizontal: true };

const anchoUtil = ({ ancho, margen }) => ancho - margen.izquierda - margen.derecha;
const LINEA = 9.9;
const ALTO_TITULOS = 12.5;

const negrita = { fontFamily: 'Helvetica-Bold' };
const derecha = { textAlign: 'right' };

const estiloTitulos = {
  flexDirection: 'row', height: ALTO_TITULOS, alignItems: 'center', backgroundColor: '#f5f5f5',
  borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#000', ...negrita,
};

// Los saldos se acumulan en punto flotante: se redondea para no imprimir "-0,00".
const importe = v => money(Math.round(Number(v || 0) * 100) / 100 || 0);
const sumar = (filas, campo) => filas.reduce((acc, f) => acc + Number(f[campo] || 0), 0);

// Ancho por exceso de cada letra en Helvetica normal o negrita, en proporción al tamaño.
function anchoLetra(c) {
  if (/[MWm@%]/.test(c)) return 0.98;
  if (/[Iijltf .,;:'|()/-]/.test(c)) return 0.34;
  if (/[A-ZÁÉÍÓÚÑÜw&]/.test(c)) return 0.78;
  if (/\d/.test(c)) return 0.556; // exacto: si no, fechas y códigos parecen no entrar en su columna
  return 0.62;
}
const anchoTexto = t => [...t].reduce((acc, c) => acc + anchoLetra(c), 0) * 8;

function cantidadLineas(texto, ancho) {
  let lineas = 1;
  let usado = 0;
  for (const palabra of String(texto ?? '').split(' ')) {
    const w = anchoTexto(palabra);
    if (usado && usado + w > ancho) { lineas += 1; usado = 0; }
    if (w > ancho) { lineas += Math.floor(w / ancho); usado = w % ancho; } else usado += w;
    usado += anchoTexto(' ');
  }
  return lineas;
}

const s = {
  datosEmpresa: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 },
  pie: { position: 'absolute', bottom: 22, width: 100, color: '#404040', ...derecha },
};

const sinCortarPalabras = palabra => [palabra];

const celda = (texto, ancho, estilo) => h(Text, {
  hyphenationCallback: sinCortarPalabras,
  style: { width: ancho, paddingHorizontal: 2, ...estilo },
}, String(texto ?? ''));

// Estimado por exceso, solo para cortar las páginas: el renglón se dibuja con su alto real.
const altoTexto = (texto, ancho) => LINEA * cantidadLineas(texto, ancho - 4);

// Nunca menos que lo que ocupan el título, los datos de la empresa y todas las notas.
const altoEncabezado = (hoja, notas) => Math.max(
  hoja.encabezado,
  62 + notas.reduce((acc, t) => acc + 8 + altoTexto(t, anchoUtil(hoja)), 0),
);
const altoUtil = (hoja, notas = []) => hoja.alto - hoja.margen.arriba - hoja.margen.abajo - altoEncabezado(hoja, notas);

const codigo = c => String(c.jerarquia || c.cuenta || c.id);

// Hay empresas que describen el ejercicio solo con el año.
function nombreEjercicio(ejercicio) {
  const descripcion = String(ejercicio.descripcion || ejercicio.id);
  return /^ejercicio/i.test(descripcion) ? descripcion : `Ejercicio ${descripcion}`;
}

// detalle: ejercicio o período que acompaña al nombre en el título.
// paginas: un arreglo de elementos por hoja, ya cortadas por quien llama.
function documentoContable({ nombre, detalle, empresa, notas = [], paginas, hoja = HOJA_LIBRO }) {
  const razonSocial = empresa.razon_social || empresa.nombre_comercial || '';
  const titulo = `${nombre} - ${detalle}  |  ${razonSocial}`;
  const domicilio = [empresa.direccion, empresa.localidad, empresa.provincia]
    .map(p => String(p ?? '').trim()).filter(Boolean).join(' - ');
  const emision = fecha(new Date());
  const { margen } = hoja;
  const pagina = {
    paddingTop: margen.arriba, paddingBottom: margen.abajo,
    paddingLeft: margen.izquierda, paddingRight: margen.derecha,
    fontFamily: 'Helvetica', fontSize: 8,
  };

  return h(Document, { title: titulo },
    ...paginas.map((contenido, i) => h(Page, { key: i, size: 'A4', orientation: hoja.horizontal ? 'landscape' : 'portrait', style: pagina },
      h(View, { fixed: true, style: { height: altoEncabezado(hoja, notas) } },
        // Con una razón social larga se achica la letra para que el título entre en un renglón.
        h(Text, { style: { fontSize: Math.min(16, 900 / titulo.length * (anchoUtil(hoja) / anchoUtil(HOJA_LIBRO))) } }, titulo),
        h(View, { style: s.datosEmpresa },
          h(Text, null, [razonSocial, empresa.cuit && `CUIT: ${empresa.cuit}`].filter(Boolean).join('   ')),
          h(Text, null, `Fecha: ${emision}`)),
        domicilio ? h(Text, { style: { marginTop: 1.5 } }, `Dirección: ${domicilio}`) : null,
        empresa.telefono ? h(Text, { style: { marginTop: 1.5 } }, `Teléfono: ${empresa.telefono}`) : null,
        ...notas.map((t, j) => h(Text, { key: j, style: { marginTop: 8 } }, t))),
      ...contenido,
      h(Text, { fixed: true, style: { ...s.pie, right: margen.derecha }, render: ({ pageNumber }) => `Página ${pageNumber}` }))));
}

module.exports = {
  HOJA_LIBRO, HOJA_VERTICAL, HOJA_HORIZONTAL, anchoUtil, altoUtil,
  LINEA, ALTO_TITULOS, negrita, derecha, estiloTitulos,
  importe, sumar, celda, altoTexto, codigo, nombreEjercicio, documentoContable,
};
