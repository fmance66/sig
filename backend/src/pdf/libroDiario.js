// Libro Diario y Libro Diario Acumulado con layout fijo, igual para todas las empresas.
// Plantilla: frontend/docs/plantillas/LIBRO DIARIO 2026.pdf (el Acumulado no tiene una propia:
// usa el mismo formato, con un bloque por período en lugar de uno por asiento).
const React = require('react');
const { View } = require('@react-pdf/renderer');
const { fecha } = require('./disenoComun');
const {
  HOJA_LIBRO, anchoUtil, altoUtil, LINEA, ALTO_TITULOS, negrita, derecha, estiloTitulos,
  importe, celda, altoTexto, codigo, nombreEjercicio, documentoContable,
} = require('./formatoContable');

const h = React.createElement;

const ANCHO_UTIL = anchoUtil(HOJA_LIBRO);
const ALTO_UTIL = altoUtil(HOJA_LIBRO);
const ANCHO = { asiento: 54, fecha: 67, saldo: 75, cuenta: 94, importe: 71 };
const ANCHO_LEYENDA = ANCHO_UTIL - ANCHO.asiento - ANCHO.fecha - ANCHO.saldo;
const ANCHO_DESCRIPCION = ANCHO_UTIL - ANCHO.cuenta - ANCHO.importe * 2;
// El Acumulado lleva cuatro columnas de importes: entra en el mismo ancho con letra más chica.
const FUENTE_ACUMULADO = 7;
const ANCHO_ACUMULADO = { cuenta: 56, importe: 59, saldo: 110 };
const ANCHO_DESCRIPCION_ACUMULADO = ANCHO_UTIL - ANCHO_ACUMULADO.cuenta - ANCHO_ACUMULADO.importe * 4;
const ALTO_TITULOS_CUENTA = 12.5;
const SEPARACION = 12;

const GRIS = '#808080';

const s = {
  titulosCuenta: {
    flexDirection: 'row', height: ALTO_TITULOS_CUENTA - 2, marginTop: 1, marginBottom: 1, alignItems: 'center',
    borderTopWidth: 0.4, borderBottomWidth: 0.4, borderColor: GRIS, color: GRIS, fontSize: 6, ...negrita,
  },
  fila: { flexDirection: 'row' },
};

const importeOVacio = v => (Number(v) ? importe(v) : '');

function filaAsiento(a, key) {
  return h(View, { key },
    h(View, { style: estiloTitulos },
      celda('Asiento', ANCHO.asiento, derecha),
      celda('Fecha', ANCHO.fecha, { textAlign: 'center' }),
      celda('Leyenda', ANCHO_LEYENDA),
      celda('Saldo', ANCHO.saldo, derecha)),
    h(View, { style: { ...s.fila, minHeight: LINEA + 1, paddingTop: 1 } },
      celda(a.numero, ANCHO.asiento, derecha),
      celda(fecha(a.fecha), ANCHO.fecha, { textAlign: 'center' }),
      celda(a.leyenda, ANCHO_LEYENDA),
      celda(importe(a.saldo), ANCHO.saldo, { ...derecha, color: '#0000ff' })));
}

function titulosCuenta(key) {
  return h(View, { key, style: s.titulosCuenta },
    celda('Cuenta', ANCHO.cuenta),
    celda('Descripción', ANCHO_DESCRIPCION),
    celda('Debe', ANCHO.importe, derecha),
    celda('Haber', ANCHO.importe, derecha));
}

function filaMovimiento(m, key) {
  return h(View, { key, style: { ...s.fila, minHeight: LINEA } },
    celda(m.cuenta_jerarquia || m.cuenta, ANCHO.cuenta),
    celda(m.cuenta_descripcion, ANCHO_DESCRIPCION),
    celda(importeOVacio(m.debe), ANCHO.importe, derecha),
    celda(importeOVacio(m.haber), ANCHO.importe, derecha));
}

// Las páginas se cortan acá y no con el salto automático de react-pdf (ver dividirEnPaginas
// en informeTabular.js). Si un bloque sigue en otra página, se repiten los títulos de sus
// renglones, pero no sus datos, igual que en la plantilla.
// bloques: [{ datos: key => elemento, altoDatos, titulos: key => elemento, renglones: [{ fila: key => elemento, alto }] }]
function armarPaginas(bloques) {
  const paginas = [[]];
  let usado = 0;
  let clave = 0;
  const agregar = (crear, alto) => { paginas[paginas.length - 1].push(crear(clave++)); usado += alto; };
  const nuevaPagina = () => { paginas.push([]); usado = 0; };
  const separador = key => h(View, { key, style: { height: SEPARACION } });

  for (const b of bloques) {
    // Los datos del bloque no quedan solos al pie: tiene que entrar también su primer renglón.
    const minimo = b.altoDatos + ALTO_TITULOS_CUENTA + (b.renglones[0]?.alto || 0);
    if (usado) {
      if (usado + SEPARACION + minimo > ALTO_UTIL) nuevaPagina();
      else agregar(separador, SEPARACION);
    }
    agregar(b.datos, b.altoDatos);
    agregar(b.titulos, ALTO_TITULOS_CUENTA);
    for (const { fila, alto } of b.renglones) {
      if (usado + alto > ALTO_UTIL) {
        nuevaPagina();
        agregar(b.titulos, ALTO_TITULOS_CUENTA);
      }
      agregar(fila, alto);
    }
  }
  return paginas;
}

function LibroDiarioDocument({ empresa, ejercicio, notas, asientos }) {
  const bloques = asientos.map(a => ({
    datos: key => filaAsiento(a, key),
    altoDatos: ALTO_TITULOS + 1 + altoTexto(a.leyenda, ANCHO_LEYENDA),
    titulos: titulosCuenta,
    renglones: a.movimientos.map(m => ({
      fila: key => filaMovimiento(m, key),
      alto: altoTexto(m.cuenta_descripcion, ANCHO_DESCRIPCION),
    })),
  }));
  return documentoContable({ nombre: 'Libro Diario', detalle: nombreEjercicio(ejercicio), empresa, notas, paginas: armarPaginas(bloques) });
}

function filaPeriodo(p, key) {
  const { saldo } = ANCHO_ACUMULADO;
  const ancho = ANCHO_UTIL - saldo * 2;
  const azul = { ...derecha, color: '#0000ff' };
  return h(View, { key },
    h(View, { style: estiloTitulos },
      celda('Período', ancho), celda('Saldo', saldo, derecha), celda('Saldo Acumulado', saldo, derecha)),
    h(View, { style: { ...s.fila, minHeight: LINEA + 1, paddingTop: 1 } },
      celda(p.etiqueta, ancho), celda(importe(p.saldo), saldo, azul), celda(importe(p.saldoAcumulado), saldo, azul)));
}

const COLUMNAS_ACUMULADO = ['Debe', 'Haber', 'Debe Acum.', 'Haber Acum.'];

function titulosCuentaAcumulado(key) {
  return h(View, { key, style: s.titulosCuenta },
    celda('Cuenta', ANCHO_ACUMULADO.cuenta),
    celda('Descripción', ANCHO_DESCRIPCION_ACUMULADO),
    ...COLUMNAS_ACUMULADO.map(titulo => celda(titulo, ANCHO_ACUMULADO.importe, derecha)));
}

function filaCuentaAcumulado(c, key) {
  return h(View, { key, style: { ...s.fila, minHeight: LINEA, fontSize: FUENTE_ACUMULADO } },
    celda(codigo(c), ANCHO_ACUMULADO.cuenta),
    celda(c.descripcion, ANCHO_DESCRIPCION_ACUMULADO),
    ...[c.debe, c.haber, c.debeAcumulado, c.haberAcumulado]
      .map(v => celda(importeOVacio(v), ANCHO_ACUMULADO.importe, derecha)));
}

function LibroDiarioAcumuladoDocument({ empresa, ejercicio, notas, periodos }) {
  const bloques = periodos.map(p => ({
    datos: key => filaPeriodo(p, key),
    altoDatos: ALTO_TITULOS + LINEA + 1,
    titulos: titulosCuentaAcumulado,
    renglones: [...p.cuentas].sort((a, b) => codigo(a).localeCompare(codigo(b))).map(c => ({
      fila: key => filaCuentaAcumulado(c, key),
      // cantidadLineas mide con letra de 8 puntos: se agranda el ancho en la misma proporción.
      alto: altoTexto(c.descripcion, 4 + (ANCHO_DESCRIPCION_ACUMULADO - 4) * (8 / FUENTE_ACUMULADO)),
    })),
  }));
  return documentoContable({ nombre: 'Libro Diario Acumulado', detalle: nombreEjercicio(ejercicio), empresa, notas, paginas: armarPaginas(bloques) });
}

module.exports = { LibroDiarioDocument, LibroDiarioAcumuladoDocument };
