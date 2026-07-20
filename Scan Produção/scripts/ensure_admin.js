const { sequelize, connectDB } = require('../config/database');
const crypto = require('crypto');

const hashPassword = (password) => crypto.createHash('sha256').update(String(password)).digest('hex');

const ensureAdmin = async () => {
  try {
    await connectDB();
    const username = '.\\admin';
    const [results] = await sequelize.query('SELECT id, username, password, role FROM usuarios WHERE username = ?', { replacements: [username] });
    if (!results || !results.length) {
      console.log('Usuário .\\admin não encontrado. Rode seed-usuarios.js se necessário.');
      process.exit(0);
    }
    const user = results[0];
    const updates = {};
    // Se password não é hash (tem menos de 64 chars), atualiza para hash
    if (!user.password || user.password.length < 64) {
      updates.password = hashPassword(user.password || 'it_nti1973');
      console.log('Atualizando senha para hash SHA-256.');
    }
    if (user.role !== 'admin') {
      updates.role = 'admin';
      console.log('Promovendo usuário para role=admin.');
    }

    if (Object.keys(updates).length) {
      const sets = Object.keys(updates).map(k => `\`${k}\` = :${k}`).join(', ');
      updates.id = user.id;
      await sequelize.query(`UPDATE usuarios SET ${sets} WHERE id = :id`, { replacements: updates });
      console.log('Usuário atualizado.');
    } else {
      console.log('Usuário já está configurado como admin e com senha em hash.');
    }

    process.exit(0);
  } catch (err) {
    console.error('Erro ao garantir admin:', err);
    process.exit(1);
  }
};

ensureAdmin();
