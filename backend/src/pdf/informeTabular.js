const React = require('react');
const { Document, Page, View, Text, StyleSheet } = require('@react-pdf/renderer');
const { fecha, money } = require('./disenoComun');

const h = React.createElement;

// Los saldos se acumulan en punto flotante: se redondea para no imprimir "-0,00".
const importe = v => money(Math.round(Number(v || 0) * 100) / 100 || 0);
const sumar = (filas, campo) => filas.reduce((acc, f) => acc + Number(f[campo] || 0), 0);
const col = (titulo, ancho) => ({ titulo, ancho });
const colImporte = (titulo, ancho = 80) => ({ titulo, ancho, derecha: true });

const FUENTE = 8;
const INTERLINEA = 1.15;
const LINEA = FUENTE * INTERLINEA;
const MARGEN = { arriba: 28, abajo: 40, lados: 30 };
// Espacio útil de una hoja A4, en puntos.
function areaUtil(horizontal) {
  const [ancho, alto] = horizontal ? [841.89, 595.28] : [595.28, 841.89];
  return { ancho: ancho - MARGEN.lados * 2, alto: alto - MARGEN.arriba - MARGEN.abajo };
}

// No va en la página: con lineHeight heredado, react-pdf no dibuja el pie numerado.
const TEXTO = { fontSize: FUENTE, lineHeight: INTERLINEA };

const s = StyleSheet.create({
  pagina: {
    paddingTop: MARGEN.arriba, paddingBottom: MARGEN.abajo, paddingHorizontal: MARGEN.lados,
    fontFamily: 'Helvetica', fontSize: FUENTE,
  },
  encabezado: { ...TEXTO, marginBottom: 4 },
  empresaFila: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  titulo: { fontSize: 13, lineHeight: INTERLINEA, fontFamily: 'Helvetica-Bold', marginBottom: 3 },
  subtitulo: { marginBottom: 2 },
  columnas: {
    flexDirection: 'row', marginTop: 5, paddingVertical: 3, fontFamily: 'Helvetica-Bold',
    borderTop: '0.75pt solid #000', borderBottom: '0.75pt solid #000',
  },
  fila: { ...TEXTO, flexDirection: 'row', paddingVertical: 2 },
  grupo: { ...TEXTO, flexDirection: 'row', paddingVertical: 3, marginTop: 6, fontFamily: 'Helvetica-Bold', backgroundColor: '#eeeeee' },
  total: { fontFamily: 'Helvetica-Bold', borderTop: '0.5pt solid #000' },
  destacada: { fontFamily: 'Helvetica-Bold' },
  celda: { paddingHorizontal: 3 },
  pie: { position: 'absolute', bottom: 20, left: MARGEN.lados, right: MARGEN.lados, flexDirection: 'row', justifyContent: 'space-between', color: '#555555' },
});

// Columna con `ancho` en puntos; sin `ancho`, se reparte el espacio que sobra.
function estiloCelda(col, sangria = 0) {
  return [
    s.celda,
    col.ancho ? { width: col.ancho } : { flex: 1 },
    { textAlign: col.derecha ? 'right' : 'left' },
    ...(sangria ? [{ paddingLeft: 3 + sangria }] : []),
  ];
}

function renderFila(fila, columnas, key) {
  if (fila.tipo === 'grupo') {
    return h(View, { key, style: s.grupo, wrap: false },
      h(Text, { style: [s.celda, { flex: 1 }] }, fila.texto),
      fila.textoDerecha ? h(Text, { style: s.celda }, fila.textoDerecha) : null);
  }
  const estilo = [s.fila];
  if (fila.tipo === 'total') estilo.push(s.total);
  if (fila.destacada) estilo.push(s.destacada);
  return h(View, { key, style: estilo, wrap: false },
    ...columnas.map((col, i) => h(Text, {
      key: i, style: estiloCelda(col, col.sangrar ? (fila.nivel || 0) * 8 : 0),
    }, String(fila.celdas[i] ?? ''))));
}

// Ancho por exceso de cada letra en Helvetica normal o negrita, en proporción al tamaño.
function anchoLetra(c) {
  if (/[MWm@%]/.test(c)) return 0.98;
  if (/[Iijltf .,;:'|()/-]/.test(c)) return 0.34;
  if (/[A-ZÁÉÍÓÚÑÜw&]/.test(c)) return 0.78;
  return 0.62;
}
const anchoTexto = t => [...t].reduce((acc, c) => acc + anchoLetra(c), 0) * FUENTE;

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

function altoFila(fila, columnas, anchoUtil) {
  if (fila.tipo === 'grupo') {
    const ancho = anchoUtil - 12 - anchoTexto(fila.textoDerecha || '');
    return 12 + LINEA * cantidadLineas(fila.texto, ancho);
  }
  const fijo = columnas.reduce((acc, c) => acc + (c.ancho || 0), 0);
  const anchoLibre = (anchoUtil - fijo) / (columnas.filter(c => !c.ancho).length || 1);
  // Los importes no se parten: entran siempre en su columna.
  const lineas = columnas.map((c, i) => (c.derecha
    ? 1
    : cantidadLineas(fila.celdas[i], (c.ancho || anchoLibre) - 6 - (c.sangrar ? (fila.nivel || 0) * 8 : 0))));
  return 4.5 + LINEA * Math.max(...lineas);
}

// Las páginas se cortan acá y no con el salto automático de react-pdf, que en cada corte
// vuelve a maquetar todas las filas que faltan: con un ejercicio completo tardaba 10 s y
// bloqueaba el servidor. El alto se estima por exceso; si igual no alcanzara, react-pdf
// parte esa página y no se pierde ninguna fila.
function dividirEnPaginas(filas, columnas, subtitulos, horizontal) {
  const area = areaUtil(horizontal);
  const altoEncabezado = 45 + 13 * INTERLINEA
    + subtitulos.reduce((acc, t) => acc + 2 + LINEA * cantidadLineas(t, area.ancho), 0);
  const disponible = area.alto - altoEncabezado;
  const altos = filas.map(f => altoFila(f, columnas, area.ancho));
  const paginas = [];
  let actual = [];
  let usado = 0;
  filas.forEach((fila, i) => {
    // El título de un grupo no queda solo al pie: tiene que entrar también su primera fila.
    const necesario = altos[i] + (fila.tipo === 'grupo' ? altos[i + 1] || 0 : 0);
    if (actual.length && usado + necesario > disponible) {
      paginas.push(actual);
      actual = [];
      usado = 0;
    }
    actual.push(fila);
    usado += altos[i];
  });
  paginas.push(actual);
  return paginas;
}

// Documento tabular común a los informes de Contabilidad e I.V.A.: encabezado (empresa,
// título, ejercicio o período y filtros) y títulos de columna repetidos en cada página, y pie numerado.
// `filas`: { tipo: 'grupo', texto, textoDerecha } | { tipo?: 'total', celdas, nivel, destacada }.
function InformeTabularDocument({ empresa, titulo, subtitulos, columnas, filas, horizontal }) {
  const paginas = dividirEnPaginas(filas, columnas, subtitulos, horizontal);
  return h(Document, { title: titulo },
    ...paginas.map((filasPagina, p) => h(Page, { key: p, size: 'A4', orientation: horizontal ? 'landscape' : 'portrait', style: s.pagina },
      h(View, { fixed: true, style: s.encabezado },
        h(View, { style: s.empresaFila },
          h(Text, { style: s.destacada }, empresa.razon_social || empresa.nombre_comercial || ''),
          h(Text, null, empresa.cuit ? `CUIT: ${empresa.cuit}` : '')),
        h(Text, { style: s.titulo }, titulo),
        ...subtitulos.map((t, i) => h(Text, { key: i, style: s.subtitulo }, t)),
        h(View, { style: s.columnas },
          ...columnas.map((col, i) => h(Text, { key: i, style: estiloCelda(col) }, col.titulo)))),
      ...filasPagina.map((f, i) => renderFila(f, columnas, i)),
      h(View, { fixed: true, style: s.pie },
        h(Text, null, `Emitido el ${fecha(new Date())}`),
        h(Text, { render: ({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}` })))));
}

module.exports = { InformeTabularDocument, importe, sumar, col, colImporte };
