const model = require('../models/informesIva');
const { streamInformePdf } = require('../services/pdfInformesIva');

function validar(req, res) {
  const { empresa, periodo } = req.query;
  if (!empresa) { res.status(400).json({ estado: 'error', mensaje: 'empresa es requerida' }); return false; }
  if (!periodo) { res.status(400).json({ estado: 'error', mensaje: 'periodo es requerido' }); return false; }
  return true;
}

function handler(fn, mensajeError) {
  return async (req, res) => {
    try {
      if (!validar(req, res)) return;
      const { modulo, empresa, periodo } = req.query;
      const data = await fn({ modulo, empresa, periodo });
      res.json({ estado: 'ok', ...(Array.isArray(data) ? { registros: data.length } : {}), resultado: data });
    } catch (err) {
      console.error(err);
      res.status(500).json({ estado: 'error', mensaje: mensajeError });
    }
  };
}

function pdf(informe) {
  return async (req, res) => {
    try {
      if (!validar(req, res)) return;
      const { modulo, empresa, periodo } = req.query;
      const stream = await streamInformePdf(informe, { modulo, empresa, periodo });
      if (!stream) return res.status(404).json({ estado: 'error', mensaje: 'No hay datos para los filtros seleccionados' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="iva-${informe}.pdf"`);
      stream.pipe(res);
    } catch (err) {
      console.error(err);
      res.status(500).json({ estado: 'error', mensaje: 'Error al generar el PDF' });
    }
  };
}

module.exports = {
  pdf,
  libro: handler(model.libro, 'Error al obtener el libro I.V.A.'),
  resumen: handler(model.resumen, 'Error al obtener el resumen por condición de I.V.A.'),
  ddjj: handler(model.ddjj, 'Error al obtener la declaración jurada de I.V.A.'),
  comprobantes: handler(model.comprobantes, 'Error al obtener el informe de comprobantes'),
  rubros: handler(model.rubros, 'Error al obtener el informe de rubros'),
  provincias: handler(model.provincias, 'Error al obtener el informe de provincias'),
  items: handler(model.items, 'Error al obtener el informe de ítems'),
  itemsPorComprobante: handler(model.itemsPorComprobante, 'Error al obtener el informe de ítems por comprobante'),
};
