const { sequelize, connectDB } = require('../config/database');

const ensureRoleColumn = async () => {
  try {
    await connectDB();
    const qi = sequelize.getQueryInterface();
    const table = 'usuarios';

    const desc = await qi.describeTable(table).catch(() => null);
    if (desc && desc.role) {
      console.log('Coluna `role` já existe em usuarios.');
      process.exit(0);
    }

    console.log('Adicionando coluna `role` em usuarios...');
    const sql = "ALTER TABLE `usuarios` ADD COLUMN `role` ENUM('admin','usuario') NOT NULL DEFAULT 'usuario';";
    await sequelize.query(sql);

    console.log('Coluna `role` adicionada com sucesso.');
    process.exit(0);
  } catch (err) {
    console.error('Erro ao adicionar coluna role:', err);
    process.exit(1);
  }
};

ensureRoleColumn();
