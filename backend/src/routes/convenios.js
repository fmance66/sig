const model = require('../models/convenios');
const { createCatalogoController } = require('../controllers/catalogo');
const { createCatalogoRouter } = require('./catalogo');

const controller = createCatalogoController(model, 'convenio');

const cantidad = (n, singular) => n > 0 && `${n} ${singular}${n === 1 ? '' : 's'}`;

async function remove(req, res) {
  try {
    const { id } = req.params;
    if (await model.remove(id)) return res.json({ estado: 'ok', mensaje: 'Convenio eliminado' });
    if (!(await model.getById(id))) {
      return res.status(404).json({ estado: 'error', mensaje: 'Convenio no encontrado' });
    }
    const { empleados, recibos } = await model.getUso(id);
    const uso = [cantidad(empleados, 'empleado'), cantidad(recibos, 'recibo')].filter(Boolean).join(' y ');
    res.status(409).json({ estado: 'error', mensaje: `No se puede eliminar el convenio: tiene ${uso}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ estado: 'error', mensaje: 'Error al eliminar convenio' });
  }
}

module.exports = createCatalogoRouter({ ...controller, remove });
