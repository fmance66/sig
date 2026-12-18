const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/auth');

router.post('/login',  controller.login);
router.post('/logout', controller.logout);
router.get ('/me',     controller.me);
router.put ('/tema',   controller.tema);

module.exports = router;
