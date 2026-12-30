const React = require('react');
const { View } = require('@react-pdf/renderer');
const {
  HOJA_LIBRO, HOJA_VERTICAL, HOJA_HORIZONTAL, anchoUtil, altoUtil, LINEA, ALTO_TITULOS, negrita, estiloTitulos,
  importe, sumar, celda, altoTexto, documentoContable,
} = require('./formatoContable');

const h = React.createElement;

const FUENTE = 8;
const SANGRIA = 8;
const ALTO_GRUPO = 4;
const SEPARACION_GRUPO = 6;
const COLOR = { positivo: '#00008b', negativo: '#8b0000', total: '#0095d9' };

const col = (titulo, ancho) => ({ titulo, ancho });
const colCentrada = (titulo, ancho) => ({ titulo, ancho, centrada: true });
const colImporte = (titulo, ancho = 80) => ({ titulo, ancho, derecha: true });
// Azul si es deudor o cero, rojo si es acreedor.
const colSaldo = (titulo, ancho) => ({ ...colImporte(titulo, ancho), saldo: true });

// Ancho exacto en Helvetica (algo mayor en negrita solo para el signo): los importes no se
// parten en dos renglones, así que si no entran en la columna se achica la letra.
const anchoNumero = t => [...t].reduce((acc, c) => acc + (/\d/.test(c) ? 0.556 : c === '-' ? 0.333 : 0.278), 0);
const fuenteNumero = (texto, ancho, fuente) => Math.min(fuente, (ancho - 4.5) / (anchoNumero(texto) || 1));

const sangria = (fila, c) => (c.sangrar ? (fila.nivel || 0) * SANGRIA : 0);

function alineacion(c) {
  if (c.derecha) return { textAlign: 'right' };
  return c.centrada ? { textAlign: 'center' } : {};
}

function renderTitulos(columnas) {
  return h(View, { key: 'titulos', style: estiloTitulos },
    ...columnas.map(c => celda(c.titulo, c.ancho, alineacion(c))));
}

function renderFila(fila, columnas, ancho, fuente, key) {
  if (fila.tipo === 'grupo') {
    return h(View, {
      key, style: { flexDirection: 'row', marginTop: SEPARACION_GRUPO, paddingVertical: ALTO_GRUPO / 2, backgroundColor: '#f5f5f5', ...negrita },
    }, celda(fila.texto, ancho));
  }
  const esTotal = fila.tipo === 'total';
  const estilo = { flexDirection: 'row', minHeight: LINEA, fontSize: fuente, ...(esTotal || fila.destacada ? negrita : {}), ...(esTotal ? { color: COLOR.total } : {}) };
  return h(View, { key, style: estilo },
    ...columnas.map((c, i) => {
      const texto = String(fila.celdas[i] ?? '');
      return celda(texto, c.ancho, {
        ...alineacion(c),
        ...(c.derecha ? { fontSize: fuenteNumero(texto, c.ancho, fuente) } : {}),
        ...(c.saldo && !esTotal ? { color: texto.startsWith('-') ? COLOR.negativo : COLOR.positivo } : {}),
        ...(c.sangrar ? { paddingLeft: 2 + sangria(fila, c) } : {}),
      });
    }));
}

function altoFila(fila, columnas, ancho, fuente) {
  if (fila.tipo === 'grupo') return SEPARACION_GRUPO + ALTO_GRUPO + altoTexto(fila.texto, ancho);
  // altoTexto mide con letra de 8 puntos: con una más chica se agranda el ancho en proporción.
  const medida = c => 4 + (c.ancho - sangria(fila, c) - 4) * (FUENTE / fuente);
  return Math.max(LINEA, ...columnas.map((c, i) => (c.derecha ? 0 : altoTexto(fila.celdas[i], medida(c)))));
}

// Las páginas se cortan acá y no con el salto automático de react-pdf, que en cada corte
// vuelve a maquetar todas las filas que faltan: con un ejercicio completo tardaba 10 s y
// bloqueaba el servidor. El alto se estima por exceso; si igual no alcanzara, react-pdf
// parte esa página y no se pierde ninguna fila.
function dividirEnPaginas(filas, columnas, ancho, fuente, disponible) {
  const altos = filas.map(f => altoFila(f, columnas, ancho, fuente));
  const paginas = [[]];
  let usado = ALTO_TITULOS;
  let grupo = null;
  filas.forEach((fila, i) => {
    // El título de un grupo no queda solo al pie: tiene que entrar también su primera fila.
    const necesario = altos[i] + (fila.tipo === 'grupo' ? altos[i + 1] || 0 : 0);
    if (paginas[paginas.length - 1].length && usado + necesario > disponible) {
      paginas.push([]);
      usado = ALTO_TITULOS;
      // Un grupo que sigue en otra hoja repite su título: si no, no se sabría de cuál es.
      if (grupo && fila.tipo !== 'grupo') {
        const continuacion = { ...grupo, texto: `${grupo.texto} (continuación)` };
        paginas[paginas.length - 1].push(continuacion);
        usado += altoFila(continuacion, columnas, ancho, fuente);
      }
    }
    if (fila.tipo === 'grupo') grupo = fila;
    paginas[paginas.length - 1].push(fila);
    usado += altos[i];
  });
  return paginas;
}

// Documento tabular común a los informes de Contabilidad e I.V.A., con los títulos de columna
// repetidos en cada página. Una columna sin `ancho` ocupa el espacio que sobra.
// `libro`: márgenes amplios de las plantillas; si no, angostos (y `horizontal` para apaisar).
// `fuente`: letra de las filas, para achicarla cuando hay muchas columnas.
// `filas`: { tipo: 'grupo', texto } | { tipo?: 'total', celdas, nivel, destacada }.
function InformeTabularDocument({ empresa, titulo, detalle, notas = [], columnas, filas, libro, horizontal, fuente = FUENTE }) {
  const hojaAngosta = horizontal ? HOJA_HORIZONTAL : HOJA_VERTICAL;
  const hoja = libro ? HOJA_LIBRO : hojaAngosta;
  const ancho = anchoUtil(hoja);
  const libre = ancho - columnas.reduce((acc, c) => acc + (c.ancho || 0), 0);
  const sinAncho = columnas.filter(c => !c.ancho).length || 1;
  const medidas = columnas.map(c => ({ ...c, ancho: c.ancho || libre / sinAncho }));
  const paginas = dividirEnPaginas(filas, medidas, ancho, fuente, altoUtil(hoja, notas));
  return documentoContable({
    nombre: titulo, detalle, empresa, notas, hoja,
    paginas: paginas.map(p => [renderTitulos(medidas), ...p.map((f, i) => renderFila(f, medidas, ancho, fuente, i))]),
  });
}

module.exports = { InformeTabularDocument, importe, sumar, col, colCentrada, colImporte, colSaldo };
