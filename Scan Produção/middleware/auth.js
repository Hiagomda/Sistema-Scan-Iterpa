const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'seu-segredo-super-secreto-mudese-em-producao';
const JWT_EXPIRY = '24h';

// Middleware para verificar autenticação
const autenticado = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1] || req.cookies?.token;

  if (!token) {
    return res.status(401).json({ 
      erro: 'Não autenticado. Token não encontrado.',
      redirect: '/login'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ 
      erro: 'Token inválido ou expirado',
      redirect: '/login'
    });
  }
};

// Gerar JWT
const gerarToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      username: user.username,
      email: user.email,
      role: user.role || 'usuario'
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRY }
  );
};

const autorizarRoles = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ erro: 'Não autenticado' });
    }

    if (!rolesPermitidos.includes(req.user.role)) {
      return res.status(403).json({ erro: 'Permissão insuficiente' });
    }

    next();
  };
};

// Verificar token
const verificarToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
};

module.exports = {
  autenticado,
  autorizarRoles,
  gerarToken,
  verificarToken,
  JWT_SECRET,
  JWT_EXPIRY
};
