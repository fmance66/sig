const { renderToStream } = require('@react-pdf/renderer');
const pool = require('../config/db');
const empresasModel = require('../models/empresas');
const asientosModel = require('../models/asientos');
const model = require('../models/informesContables');
const { fecha } = require('../pdf/disenoComun');
const { InformeTabularDocument, importe, sumar, col, colImporte } = require('../pdf/informeTabular');

const conDescripcion = (id, descripcion) => (descripcion ? `${id} - ${descripcion}` : `${id}`);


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
      subtitulos: filtrosCuentaLeyenda(q),
      columnas: [col('Fecha', 55), col('Asiento', 45), col('Leyenda'), colImporte('Debe'), colImporte('Haber'), colImporte('Saldo Acum.', 85)],
      filas: cuentas.flatMap(c => [
        { tipo: 'grupo', texto: conDescripcion(c.cuenta, c.descripcion) },
        ...c.movimientos.map(m => ({
          celdas: [fecha(m.fecha), m.numero, m.leyenda, importe(m.debe), importe(m.haber), importe(m.saldoAcumulado)],
        })),
        { tipo: 'total', celdas: ['', '', 'Total de la cuenta', importe(c.debe), importe(c.haber), importe(c.saldo)] },
      ]),
    };
  },

  'balance-general': async (ejercicio, empresa) => {
    const filas = [];
    const recorrer = (nodos, nivel) => nodos.forEach(({ data, children }) => {
      filas.push({
        nivel,
        destacada: children.length > 0,
        celdas: [data.id, data.descripcion, importe(data.debe), importe(data.haber), importe(data.saldo)],
      });
      recorrer(children, nivel + 1);
    });
    recorrer(await model.balanceGeneral(ejercicio, empresa), 0);
    return {
      titulo: 'Balance General',
      columnas: [col('Cuenta', 80), { titulo: 'Descripción', sangrar: true }, colImporte('Debe', 85), colImporte('Haber', 85), colImporte('Saldo', 85)],
      filas,
    };
  },

  'balance-sumas-saldos': async (ejercicio, empresa) => {
    const cuentas = await model.balanceSumasYSaldos(ejercicio, empresa);
    const filas = cuentas.map(c => ({ celdas: [c.id, c.descripcion, importe(c.debe), importe(c.haber), importe(c.saldo)] }));
    if (filas.length) {
      filas.push({
        tipo: 'total',
        celdas: ['', 'Totales', importe(sumar(cuentas, 'debe')), importe(sumar(cuentas, 'haber')), importe(sumar(cuentas, 'saldo'))],
      });
    }
    return {
      titulo: 'Balance de Sumas y Saldos',
      columnas: [col('Cuenta', 80), col('Descripción'), colImporte('Debe', 85), colImporte('Haber', 85), colImporte('Saldo', 85)],
      filas,
    };
  },

  'libro-diario': async (ejercicio, empresa, q) => {
    const asientos = await asientosModel.listConMovimientos(ejercicio, empresa, { cuenta: q.cuenta, leyenda: q.leyenda });
    return {
      titulo: 'Libro Diario',
      subtitulos: filtrosCuentaLeyenda(q),
      columnas: [col('Cuenta', 75), col('Descripción'), col('Leyenda'), colImporte('Debe'), colImporte('Haber')],
      filas: asientos.flatMap(a => [
        {
          tipo: 'grupo',
          texto: [`Asiento N° ${a.numero}`, a.leyenda].filter(Boolean).join(' - '),
          textoDerecha: fecha(a.fecha),
        },
        ...a.movimientos.map(m => ({
          celdas: [m.cuenta, m.cuenta_descripcion, m.leyenda, importe(m.debe), importe(m.haber)],
        })),
        { tipo: 'total', celdas: ['', '', 'Total del asiento', importe(sumar(a.movimientos, 'debe')), importe(sumar(a.movimientos, 'haber'))] },
      ]),
    };
  },

  'libro-diario-acumulado': async (ejercicio, empresa, q) => {
    const periodo = PERIODOS[q.periodo] ? q.periodo : 'mensual';
    const grupos = await model.libroDiarioAcumulado(ejercicio, empresa, periodo);
    return {
      titulo: 'Libro Diario Acumulado',
      subtitulos: [`Agrupado por: ${PERIODOS[periodo]}`],
      columnas: [col('Cuenta', 75), col('Descripción'), colImporte('Debe', 78), colImporte('Haber', 78), colImporte('Debe Acum.', 78), colImporte('Haber Acum.', 78)],
      filas: grupos.flatMap(g => [
        { tipo: 'grupo', texto: g.etiqueta, textoDerecha: `Saldo: ${importe(g.saldo)}    Saldo acumulado: ${importe(g.saldoAcumulado)}` },
        ...g.cuentas.map(c => ({
          celdas: [c.cuenta, c.descripcion, importe(c.debe), importe(c.haber), importe(c.debeAcumulado), importe(c.haberAcumulado)],
        })),
      ]),
    };
  },

  'libro-centros-costo': async (ejercicio, empresa) => {
    const centros = await model.libroCentrosCosto(ejercicio, empresa);
    return {
      titulo: 'Libro de Centros de Costo',
      columnas: [col('Fecha', 53), col('Asiento', 42), col('Cuenta', 70), col('Descripción'), colImporte('Debe', 75), colImporte('Haber', 75), colImporte('Saldo Acum.', 78)],
      filas: centros.flatMap(c => [
        { tipo: 'grupo', texto: conDescripcion(c.centro_de_costo, c.descripcion) },
        ...c.movimientos.map(m => ({
          celdas: [fecha(m.fecha), m.numero, m.cuenta, m.cuenta_descripcion, importe(m.debe), importe(m.haber), importe(m.saldoAcumulado)],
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
      columnas: [col('Centro de Costo', 110), col('Descripción'), colImporte('Saldo', 100)],
      filas,
    };
  },
};

async function textoEjercicio(ejercicio, empresa) {
  const { rows } = await pool.query(
    'SELECT id, descripcion, fecha_desde, fecha_hasta FROM cnt_ejercicio WHERE id = $1 AND empresa = $2', [ejercicio, empresa]
  );
  const e = rows[0];
  if (!e) return `Ejercicio: ${ejercicio}`;
  const rango = e.fecha_desde && e.fecha_hasta ? ` (${fecha(e.fecha_desde)} al ${fecha(e.fecha_hasta)})` : '';
  return `Ejercicio: ${conDescripcion(e.id, e.descripcion)}${rango}`;
}

// Devuelve null si el informe no tiene datos para esos filtros.
async function streamInformePdf(informe, ejercicio, empresaId, query) {
  const { titulo, subtitulos = [], columnas, filas } = await INFORMES[informe](ejercicio, empresaId, query);
  if (!filas.length) return null;
  const empresa = await empresasModel.getById(empresaId) ?? {};
  return renderToStream(InformeTabularDocument({
    empresa, titulo, columnas, filas,
    subtitulos: [await textoEjercicio(ejercicio, empresaId), ...subtitulos],
  }));
}

module.exports = { streamInformePdf, INFORMES_PDF: Object.keys(INFORMES) };
