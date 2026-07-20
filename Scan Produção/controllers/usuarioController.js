const Usuario = require('../models/usuario');
const crypto = require('crypto');

const hashPassword = (password) => {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
};

const gerarEmailAutomatizado = (username) => {
  const base = String(username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'usuario';

  return `${base}@local.invalid`;
};

const sanitizarUsuario = (usuario) => ({
  id: usuario.id,
  username: usuario.username,
  email: usuario.email,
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
    const { username, email, password, role = 'usuario', ativo = true } = req.body;
    if (!username || !password) {
      return res.status(400).json({ erro: 'username e password são obrigatórios' });
    }

    const existente = await Usuario.findOne({ where: { username } });
    if (existente) {
      return res.status(400).json({ erro: 'Já existe usuário com esse username' });
    }

    const usuario = await Usuario.create({
      username,
      email: email || gerarEmailAutomatizado(username),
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
    const { username, email, password, role, ativo } = req.body;

    const usuario = await Usuario.findByPk(id);
    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }

    if (username && username !== usuario.username) {
      const existenteUsername = await Usuario.findOne({ where: { username } });
      if (existenteUsername) {
        return res.status(400).json({ erro: 'Já existe usuário com esse username' });
      }
      usuario.username = username;
    }

    if (email && email !== usuario.email) {
      const existenteEmail = await Usuario.findOne({ where: { email } });
      if (existenteEmail) {
        return res.status(400).json({ erro: 'Já existe usuário com esse email' });
      }
      usuario.email = email;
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
