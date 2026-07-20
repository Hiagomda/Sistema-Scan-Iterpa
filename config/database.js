const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME || 'scan_testes',
  process.env.DB_USER || 'scan_app',
  process.env.DB_PASS || '123456',   // <-- corrigido para DB_PASS
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: process.env.DB_DIALECT || 'mysql', // MariaDB usa driver mysql2
    logging: false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexão com MariaDB estabelecida com sucesso!');
    
    await sequelize.sync({ alter: false });
    // Garantir colunas extras necessárias sem depender de migration manual
    await ensureDocumentoColumns();
    console.log('✅ Modelos sincronizados com o banco de dados!');
  } catch (error) {
    console.error('❌ Erro ao conectar ao banco de dados:', error);
    process.exit(1);
  }
};

const ensureDocumentoColumns = async () => {
  const [rows] = await sequelize.query("SHOW COLUMNS FROM documentos LIKE 'uploaded_by'");
  if (!rows || rows.length === 0) {
    await sequelize.query("ALTER TABLE documentos ADD COLUMN uploaded_by VARCHAR(100) NULL AFTER municipio");
  }
};

module.exports = { sequelize, connectDB };
