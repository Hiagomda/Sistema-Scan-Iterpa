const express = require('express');
const router = express.Router();
const { autenticado, autorizarRoles } = require('../middleware/auth');
const { listarLogsSistema } = require('../controllers/logController');

router.get('/', autenticado, autorizarRoles('admin'), listarLogsSistema);

module.exports = router;
