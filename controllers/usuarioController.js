const Usuario = require('../models/usuario');
const crypto = require('crypto');

const hashPassword = (password) => {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
};

const sanitizarUsuario = (usuario) => ({
  id: usuario.id,
  nome: usuario.nome,
  sobrenome: usuario.sobrenome,
  username: usuario.username,
  role: usuario.role,
  ativo: usuario.ativo,
  created_at: usuario.created_at,
  updated_at: usuario.updated_at
});

const listarUsuarios = async (req, res) => {
  try {
    const usuarios = await Usuario.findAll({ order: [['id', 'DESC']] });
    res.json({ usuarios: usuarios.map(sanitizarUsuario) });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao listar usuários', detalhes: error.message });
  }
};

const criarUsuario = async (req, res) => {
  try {
    const { nome, sobrenome, username, password, role = 'usuario', ativo = true } = req.body;
    if (!nome || !sobrenome || !username || !password) {
      return res.status(400).json({ erro: 'nome, sobrenome, username e password são obrigatórios' });
    }

    const existente = await Usuario.findOne({ where: { username } });
    if (existente) {
      return res.status(400).json({ erro: 'Já existe usuário com esse username' });
    }

    const usuario = await Usuario.create({
      nome,
      sobrenome,
      username,
      password_hash: hashPassword(password),
      role,
      ativo
    });

    res.status(201).json({ usuario: sanitizarUsuario(usuario) });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao criar usuário', detalhes: error.message });
  }
};

const atualizarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, sobrenome, username, password, role, ativo } = req.body;

    const usuario = await Usuario.findByPk(id);
    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }

    if (nome) usuario.nome = nome;
    if (sobrenome) usuario.sobrenome = sobrenome;

    if (username && username !== usuario.username) {
      const existenteUsername = await Usuario.findOne({ where: { username } });
      if (existenteUsername) {
        return res.status(400).json({ erro: 'Já existe usuário com esse username' });
      }
      usuario.username = username;
    }

    if (password) usuario.password_hash = hashPassword(password);
    if (role) usuario.role = role;
    if (ativo !== undefined) usuario.ativo = ativo;

    await usuario.save();
    res.json({ usuario: sanitizarUsuario(usuario) });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao atualizar usuário', detalhes: error.message });
  }
};

const excluirUsuario = async (req, res) => {
  try {
    const { id } = req.params;

    if (String(req.user?.id) === String(id)) {
      return res.status(400).json({ erro: 'Você não pode excluir o próprio usuário' });
    }

    const usuario = await Usuario.findByPk(id);
    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }

    await usuario.destroy();
    res.json({ mensagem: 'Usuário excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao excluir usuário', detalhes: error.message });
  }
};

module.exports = {
  listarUsuarios,
  criarUsuario,
  atualizarUsuario,
  excluirUsuario
};