const express = require('express');
const router  = express.Router();
const controller = require('../controllers/informesContables');
const { INFORMES_PDF } = require('../services/pdfInformesContables');

router.get('/mayor-cuentas',          controller.mayorCuentas);          // ?empresa=&ejercicio=&cuenta=&leyenda=
router.get('/balance-general',        controller.balanceGeneral);        // ?empresa=&ejercicio=
router.get('/balance-sumas-saldos',   controller.balanceSumasSaldos);    // ?empresa=&ejercicio=
router.get('/libro-diario-acumulado', controller.libroDiarioAcumulado);  // ?empresa=&ejercicio=&periodo=mensual|trimestral|anual
router.get('/libro-centros-costo',    controller.libroCentrosCosto);     // ?empresa=&ejercicio=
router.get('/balance-centros-costo',  controller.balanceCentrosCosto);   // ?empresa=&ejercicio=

// Versión PDF: /<informe>/pdf con los mismos parámetros que la versión JSON. Incluye
// además /libro-diario/pdf (?cuenta=&leyenda=), cuya pantalla es el Listado de Asientos.
INFORMES_PDF.forEach(informe => router.get(`/${informe}/pdf`, controller.pdf(informe)));

module.exports = router;
