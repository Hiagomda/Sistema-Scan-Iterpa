const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { connectDB } = require('./config/database');
const documentosRoutes = require('./routes/documentos');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir arquivos estáticos da pasta uploads (opcional)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Servir interface frontend
app.use(express.static(path.join(__dirname, 'public')));

// Rotas da API
app.use('/', documentosRoutes);

// Tratamento de erros do Multer
app.use((err, req, res, next) => {
  if (err instanceof require('multer').MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxUploadMb = parseInt(process.env.MAX_UPLOAD_MB || '200', 10);
      return res.status(400).json({ 
        erro: `Arquivo muito grande. Tamanho máximo: ${maxUploadMb}MB` 
      });
    }
    return res.status(400).json({ 
      erro: 'Erro no upload do arquivo',
      detalhes: err.message 
    });
  }
  
  if (err.message === 'Apenas arquivos PDF são permitidos!') {
    return res.status(400).json({ 
      erro: err.message 
    });
  }

  console.error('Erro não tratado:', err);
  res.status(500).json({ 
    erro: 'Erro interno do servidor',
    detalhes: err.message 
  });
});

// Rota 404
app.use((req, res) => {
  res.status(404).json({ 
    erro: 'Endpoint não encontrado' 
  });
});

// Inicializar servidor
const startServer = async () => {
  try {
    // Conectar ao banco de dados
    await connectDB();
    
    // Iniciar servidor HTTP
    app.listen(PORT, () => {
      console.log(`\n🚀 Servidor rodando na porta ${PORT}`);
      console.log(`📍 URL: http://localhost:${PORT}`);
      console.log(`\n📚 Endpoints disponíveis:`);
      console.log(`   POST   /upload - Upload de documento PDF`);
      console.log(`   GET    /documentos - Listar documentos`);
      console.log(`   GET    /documentos/:id - Obter documento`);
      console.log(`   GET    /documentos/:id/download - Download PDF`);
      console.log(`   GET    /disco/info - Obter informações de disco`);
      console.log(`\n💡 Dica: Use ?ocr=true no upload para extrair texto do PDF\n`);
    });
  } catch (error) {
    console.error('❌ Erro ao iniciar o servidor:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;
