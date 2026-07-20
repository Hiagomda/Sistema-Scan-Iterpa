require('dotenv').config();
const { connectDB } = require('./config/database');
const Usuario = require('./models/usuario');
const crypto = require('crypto');

const hashPassword = (password) => crypto.createHash('sha256').update(String(password)).digest('hex');

const seedUsuarios = async () => {
  try {
    await connectDB();

    // Usuário padrão solicitado para o login
    const usuariosPadroes = [
      {
        username: '.\\admin',
        email: 'admin@scan.local',
        password: hashPassword('it_nti1973'),
        role: 'admin',
        ativo: true
      }
    ];

    for (const user of usuariosPadroes) {
      const existe = await Usuario.findOne({ where: { username: user.username } });
      
      if (!existe) {
        await Usuario.create(user);
        console.log(`✅ Usuário criado: ${user.username}`);
      } else {
        console.log(`⚠️  Usuário já existe: ${user.username}`);
      }
    }

    console.log('\n✅ Seed de usuários concluído!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao fazer seed de usuários:', error);
    process.exit(1);
  }
};

seedUsuarios();
