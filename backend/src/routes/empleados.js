const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/empleados');
const lsdController = require('../controllers/empleadoLsd');

router.get   ('/',    controller.list);    // ?empresa=icp_sa
// Antes de /:id, que si no las toma como un id.
router.get   ('/convenios',  controller.listConvenios);
router.get   ('/categorias', controller.listCategorias);
router.get   ('/:id', controller.getOne);
router.post  ('/',    controller.create);
router.put   ('/:id', controller.update);
router.delete('/:id', controller.remove);

router.get('/:id/lsd', lsdController.getOne);
router.put('/:id/lsd', lsdController.upsert);

module.exports = router;
