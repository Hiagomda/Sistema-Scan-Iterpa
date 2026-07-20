const fs = require('fs');
const path = require('path');
require('dotenv').config();

const { sequelize } = require('./config/database');
const Documento = require('./models/documento');

(async () => {
  try {
    await sequelize.authenticate();
    console.log('Conectado ao banco, iniciando migração...');

    const docs = await Documento.findAll({ where: { arquivo_blob: null } });
    console.log(`Encontrados ${docs.length} documentos para migrar.`);

    for (const doc of docs) {
      if (doc.arquivo_pdf && fs.existsSync(doc.arquivo_pdf)) {
        const buffer = fs.readFileSync(doc.arquivo_pdf);
        doc.arquivo_blob = buffer;
        await doc.save();
        try { fs.unlinkSync(doc.arquivo_pdf); } catch(e) {}
        console.log(`Migrado doc id=${doc.id} tamanho=${buffer.length}`);
      } else {
        console.log(`Ignorado id=${doc.id} (arquivo legado não encontrado)`);
      }
    }

    console.log('Migração concluída.');
    await sequelize.close();
    process.exit(0);
  } catch (err) {
    console.error('Erro na migração:', err);
    process.exit(1);
  }
})();
