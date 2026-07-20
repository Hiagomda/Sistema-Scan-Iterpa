const express = require('express');
const router = express.Router();
const { gerarToken, autenticado } = require('../middleware/auth');
const Usuario = require('../models/usuario');
const crypto = require('crypto');

const hashPassword = (password) => crypto.createHash('sha256').update(String(password)).digest('hex');

router.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ 
        erro: 'Username e password são obrigatórios' 
      });
    }

    const usuario = await Usuario.findOne({ 
      where: { username },
      raw: true
    });

    if (!usuario) {
      return res.status(401).json({ 
        erro: 'Usuário ou senha incorretos' 
      });
    }

    const senhaHash = hashPassword(password);
    const senhaValida = usuario.password_hash === senhaHash;

    if (!senhaValida) {
      return res.status(401).json({ 
        erro: 'Usuário ou senha incorretos' 
      });
    }

    if (!usuario.ativo) {
      return res.status(403).json({ 
        erro: 'Usuário desativado' 
      });
    }

    const token = gerarToken(usuario);

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 24 * 60 * 60 * 1000
    });

    res.json({
      mensagem: 'Login realizado com sucesso',
      token,
      usuario: {
        id: usuario.id,
        username: usuario.username,
        role: usuario.role || 'usuario'
      }
    });
  } catch (error) {
    console.error('Erro ao fazer login:', error);
    res.status(500).json({ 
      erro: 'Erro ao fazer login',
      detalhes: error.message 
    });
  }
});

router.post('/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ mensagem: 'Logout realizado com sucesso' });
});

router.get('/auth/validate', (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      valido: false,
      erro: 'Token não fornecido' 
    });
  }

  const { verificarToken } = require('../middleware/auth');
  const decoded = verificarToken(token);

  if (!decoded) {
    return res.status(401).json({ 
      valido: false,
      erro: 'Token inválido ou expirado' 
    });
  }

  res.json({ 
    valido: true,
    usuario: decoded 
  });
});

router.get('/auth/me', autenticado, (req, res) => {
  res.json({
    usuario: req.user
  });
});

module.exports = router;
