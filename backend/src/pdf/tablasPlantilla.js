// Piezas compartidas por los dos formatos fijos basados en las plantillas de
// frontend/docs/plantillas: el recibo (reciboLey27802.js) y el libro (libroArt52.js).
const React = require('react');
const { View, Text } = require('@react-pdf/renderer');
const { unidad } = require('./disenoComun');

const h = React.createElement;

const BORDE = '#b4bfce';
const FONDO = '#edf1f7';
const LINEA_VACIA = '____________';

const sinGuiones = palabra => [palabra];
const PADDING_FILA = 2.6;

const s = {
  tabla: { borderTopWidth: 0.75, borderLeftWidth: 0.75, borderColor: BORDE },
  fila: { flexDirection: 'row' },
  celda: {
    borderRightWidth: 0.75, borderBottomWidth: 0.75, borderColor: BORDE,
    paddingHorizontal: 6, justifyContent: 'center',
  },
};

// columnas: [{ ancho?, alinear? }] — sin ancho, la columna ocupa el espacio restante.
// filas: [{ celdas: [texto|elemento], destacada? }]
function tabla(columnas, filas, { estilo, padding = PADDING_FILA } = {}) {
  return h(View, { style: [s.tabla, estilo] },
    ...filas.map((fila, i) => h(View, { key: i, style: s.fila, wrap: false },
      ...columnas.map((col, j) => h(View, {
        key: j,
        style: [
          s.celda, { paddingVertical: padding },
          col.ancho ? { width: col.ancho } : { flexGrow: 1, flexBasis: 0 },
          fila.destacada ? { backgroundColor: FONDO } : null,
        ],
      }, h(Text, {
        hyphenationCallback: sinGuiones,
        style: { textAlign: col.alinear || 'left', fontWeight: fila.destacada || col.negrita ? 700 : 'normal' },
      }, fila.celdas[j] ?? ''))))));
}

function etiqueta(titulo, valor) {
  return h(Text, { hyphenationCallback: sinGuiones }, h(Text, { style: { fontWeight: 700 } }, `${titulo}: `), valor || LINEA_VACIA);
}

function textoUnidad(c) {
  if (c.unidad_visible === false || !Number(c.unidad)) return '';
  return `${unidad(c.unidad, c.decimales_unidad)} ${c.simbolo_unidad || ''}`.trim();
}

const unir = (partes, separador) => partes.map(p => String(p ?? '').trim()).filter(Boolean).join(separador);

function domicilioEmpresa(recibo) {
  const localidad = recibo.empresa_cpa
    ? unir([recibo.empresa_localidad, `(${recibo.empresa_cpa})`], ' ')
    : recibo.empresa_localidad;
  return unir([recibo.empresa_direccion, localidad, recibo.empresa_provincia], ', ');
}

const nombreEmpleado = r => unir([r.apellido, r.nombre], ', ');
const periodoRecibo = r => r.periodo_recibo || r.periodo;
const costoLaboralTotal = r => Number(r.costo_laboral) || (Number(r.sueldo_bruto) + Number(r.contribucion));

module.exports = {
  PADDING_FILA,
  tabla, etiqueta, textoUnidad, domicilioEmpresa, nombreEmpleado, periodoRecibo, costoLaboralTotal,
};
