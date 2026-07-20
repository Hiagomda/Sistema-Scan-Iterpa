const express = require('express');
const router = express.Router();
const { autenticado, autorizarRoles } = require('../middleware/auth');
const { listarUsuarios, criarUsuario, atualizarUsuario, excluirUsuario } = require('../controllers/usuarioController');

router.use(autenticado, autorizarRoles('admin'));

router.get('/', listarUsuarios);
router.post('/', criarUsuario);
router.patch('/:id', atualizarUsuario);
router.delete('/:id', excluirUsuario);

module.exports = router;