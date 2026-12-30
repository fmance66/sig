const model = require('../models/categorias');
const { createCatalogoController } = require('../controllers/catalogo');
const { createCatalogoRouterCompuesto } = require('./catalogo');

const idParams = ['id', 'convenio'];
const controller = createCatalogoController(model, 'categoría', { idParams, filtroParams: ['convenio'] });

async function remove(req, res) {
  try {
    const clave = [req.params.id, req.params.convenio];
    if (await model.remove(clave)) return res.json({ estado: 'ok', mensaje: 'Categoría eliminada' });
    if (!(await model.getById(clave))) {
      return res.status(404).json({ estado: 'error', mensaje: 'Categoría no encontrada' });
    }
    res.status(409).json({
      estado: 'error', mensaje: 'No se puede eliminar la categoría: la usan empleados o recibos',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ estado: 'error', mensaje: 'Error al eliminar categoría' });
  }
}

module.exports = createCatalogoRouterCompuesto({ ...controller, remove }, idParams); // ?convenio=X
