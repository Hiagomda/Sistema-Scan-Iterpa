const { sequelize } = require('../config/database');

(async () => {
  try {
    await sequelize.authenticate();
    console.log('Conectado ao DB com sucesso. Tentando SET GLOBAL...');
    await sequelize.query('SET GLOBAL max_allowed_packet = 268435456');
    const [rows] = await sequelize.query("SHOW VARIABLES LIKE 'max_allowed_packet'");
    console.log('Resultado:', rows);
    process.exit(0);
  } catch (err) {
    console.error('Erro ao executar SET GLOBAL:', err.message);
    process.exit(1);
  }
})();
