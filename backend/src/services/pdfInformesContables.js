const { renderToStream } = require('@react-pdf/renderer');
const pool = require('../config/db');
const empresasModel = require('../models/empresas');
const asientosModel = require('../models/asientos');
const model = require('../models/informesContables');
const { fecha } = require('../pdf/disenoComun');
const { InformeTabularDocument, importe, sumar, col, colCentrada, colImporte, colSaldo } = require('../pdf/informeTabular');
const { LibroDiarioDocument, LibroDiarioAcumuladoDocument } = require('../pdf/libroDiario');
const { codigo, nombreEjercicio } = require('../pdf/formatoContable');

const conDescripcion = (id, descripcion) => (descripcion ? `${id} - ${descripcion}` : `${id}`);
const porCodigo = (a, b) => codigo(a).localeCompare(codigo(b));

const COLUMNAS_BALANCE = [colCentrada('Cuenta', 64), { ...col('Descripción'), sangrar: true }, colImporte('Debe', 68), colImporte('Haber', 68), colSaldo('Saldo', 68)];
const celdasBalance = c => [codigo(c), c.descripcion, importe(c.debe), importe(c.haber), importe(c.saldo)];
// El saldo no se totaliza: con Debe y Haber iguales siempre da cero.
const totalBalance = cuentas => ({ tipo: 'total', celdas: ['', '', importe(sumar(cuentas, 'debe')), importe(sumar(cuentas, 'haber')), ''] });

const PERIODOS = { mensual: 'Mensual', trimestral: 'Trimestral', anual: 'Anual' };

function filtrosCuentaLeyenda({ cuenta, leyenda }) {
  const partes = [cuenta && `Cuenta: ${cuenta}`, leyenda && `Leyenda: ${leyenda}`].filter(Boolean);
  return partes.length ? [`Filtros: ${partes.join('  |  ')}`] : [];
}

// Cada informe trae los mismos datos que su pantalla y los pasa a filas del documento.
// El detalle que en pantalla está en renglones desplegables acá va siempre completo.
const INFORMES = {
  'mayor-cuentas': async (ejercicio, empresa, q) => {
    const cuentas = await model.mayorCuentas(ejercicio, empresa, { cuenta: q.cuenta, leyenda: q.leyenda });
    return {
      titulo: 'Mayor de Cuentas',
      notas: filtrosCuentaLeyenda(q),
      columnas: [col('Fecha', 48), colCentrada('Asiento', 38), col('Leyenda'), colImporte('Debe', 65), colImporte('Haber', 65), colSaldo('Saldo Acum.', 66)],
      filas: cuentas.sort(porCodigo).flatMap(c => [
        { tipo: 'grupo', texto: conDescripcion(codigo(c), c.descripcion) },
        ...c.movimientos.map(m => ({
          celdas: [fecha(m.fecha), m.numero, m.leyenda, importe(m.debe), importe(m.haber), importe(m.saldoAcumulado)],
        })),
        { tipo: 'total', celdas: ['', '', 'Total de la cuenta', importe(c.debe), importe(c.haber), importe(c.saldo)] },
      ]),
    };
  },

  'balance-general': async (ejercicio, empresa) => {
    const filas = [];
    const recorrer = (nodos, nivel) => [...nodos].sort((a, b) => porCodigo(a.data, b.data)).forEach(({ data, children }) => {
      filas.push({ nivel, destacada: children.length > 0, celdas: celdasBalance(data) });
      recorrer(children, nivel + 1);
    });
    const arbol = await model.balanceGeneral(ejercicio, empresa);
    recorrer(arbol, 0);
    if (filas.length) filas.push(totalBalance(arbol.map(n => n.data)));
    return { titulo: 'Balance General', columnas: COLUMNAS_BALANCE, filas };
  },

  // Plantilla: frontend/docs/plantillas/SUMAS Y SALDOS.pdf
  'balance-sumas-saldos': async (ejercicio, empresa) => {
    const cuentas = await model.balanceSumasYSaldos(ejercicio, empresa);
    const filas = cuentas.sort(porCodigo).map(c => ({ celdas: celdasBalance(c) }));
    if (filas.length) filas.push(totalBalance(cuentas));
    return { titulo: 'Balance de Sumas y Saldos', columnas: COLUMNAS_BALANCE, filas };
  },

  'libro-centros-costo': async (ejercicio, empresa) => {
    const centros = await model.libroCentrosCosto(ejercicio, empresa);
    return {
      titulo: 'Libro de Centros de Costo',
      fuente: 7,
      columnas: [col('Fecha', 41), colCentrada('Asiento', 36), colCentrada('Cuenta', 57), col('Descripción'), colImporte('Debe', 59), colImporte('Haber', 59), colSaldo('Saldo Acum.', 59)],
      filas: centros.flatMap(c => [
        { tipo: 'grupo', texto: conDescripcion(c.centro_de_costo, c.descripcion) },
        ...c.movimientos.map(m => ({
          celdas: [fecha(m.fecha), m.numero, codigo(m), m.cuenta_descripcion, importe(m.debe), importe(m.haber), importe(m.saldoAcumulado)],
        })),
        { tipo: 'total', celdas: ['', '', '', 'Total del centro', importe(c.debe), importe(c.haber), importe(c.saldo)] },
      ]),
    };
  },

  'balance-centros-costo': async (ejercicio, empresa) => {
    const centros = await model.balanceCentrosCosto(ejercicio, empresa);
    const filas = centros.map(c => ({ celdas: [c.centro_de_costo, c.descripcion, importe(c.saldo)] }));
    if (filas.length) filas.push({ tipo: 'total', celdas: ['', 'Total', importe(sumar(centros, 'saldo'))] });
    return {
      titulo: 'Balance de Centros de Costo',
      columnas: [col('Centro de Costo', 110), col('Descripción'), colSaldo('Saldo', 100)],
      filas,
    };
  },
};

async function getEjercicio(ejercicio, empresa) {
  const { rows } = await pool.query(
    'SELECT id, descripcion FROM cnt_ejercicio WHERE id = $1 AND empresa = $2', [ejercicio, empresa]
  );
  return rows[0] ?? { id: ejercicio };
}

// Los libros diarios no usan el documento tabular común: cada asiento o período es un bloque.
const LIBROS = {
  'libro-diario': async (ejercicio, empresa, q) => {
    const asientos = await asientosModel.listConMovimientos(ejercicio, empresa, { cuenta: q.cuenta, leyenda: q.leyenda });
    if (!asientos.length) return null;
    // El libro va en orden cronológico; los números solo lo siguen si se renumeró el ejercicio.
    asientos.sort((x, y) => new Date(x.fecha) - new Date(y.fecha) || x.numero - y.numero);
    return encabezado => LibroDiarioDocument({ ...encabezado, notas: filtrosCuentaLeyenda(q), asientos });
  },

  'libro-diario-acumulado': async (ejercicio, empresa, q) => {
    const periodo = PERIODOS[q.periodo] ? q.periodo : 'mensual';
    const periodos = await model.libroDiarioAcumulado(ejercicio, empresa, periodo);
    if (!periodos.length) return null;
    return encabezado => LibroDiarioAcumuladoDocument({ ...encabezado, notas: [`Agrupado por: ${PERIODOS[periodo]}`], periodos });
  },
};

async function streamLibroPdf(informe, ejercicio, empresaId, query) {
  const armar = await LIBROS[informe](ejercicio, empresaId, query);
  if (!armar) return null;
  return renderToStream(armar({
    empresa: await empresasModel.getById(empresaId) ?? {},
    ejercicio: await getEjercicio(ejercicio, empresaId),
  }));
}

// Devuelve null si el informe no tiene datos para esos filtros.
async function streamInformePdf(informe, ejercicio, empresaId, query) {
  if (LIBROS[informe]) return streamLibroPdf(informe, ejercicio, empresaId, query);
  const documento = await INFORMES[informe](ejercicio, empresaId, query);
  if (!documento.filas.length) return null;
  return renderToStream(InformeTabularDocument({
    ...documento,
    libro: true,
    empresa: await empresasModel.getById(empresaId) ?? {},
    detalle: nombreEjercicio(await getEjercicio(ejercicio, empresaId)),
  }));
}

module.exports = { streamInformePdf, INFORMES_PDF: [...Object.keys(INFORMES), ...Object.keys(LIBROS)] };
