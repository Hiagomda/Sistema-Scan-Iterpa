const { sequelize } = require('../config/database');

(async () => {
  try {
    await sequelize.authenticate();
    console.log('Conectado ao DB com sucesso.');
    const [rows] = await sequelize.query("SHOW VARIABLES WHERE Variable_name IN ('max_allowed_packet','net_read_timeout','net_write_timeout')");
    console.log(rows);
    process.exit(0);
  } catch (err) {
    console.error('Erro ao checar variáveis do DB:', err.message);
    process.exit(1);
  }
})();
