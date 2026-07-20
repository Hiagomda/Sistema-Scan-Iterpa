const { sequelize, connectDB } = require('../config/database');

const list = async () => {
  try {
    await connectDB();
    const [results] = await sequelize.query('SELECT id, username, email, password, role, ativo FROM usuarios LIMIT 20');
    console.log(JSON.stringify(results, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('Erro list users:', err);
    process.exit(1);
  }
};

list();
