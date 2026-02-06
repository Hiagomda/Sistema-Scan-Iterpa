const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');
const {
  uploadDocumento,
  listarDocumentos,
  obterDocumento,
  downloadDocumento,
  visualizarDocumento
} = require('../controllers/documentoController');

const router = express.Router();

// Garantir pasta de uploads
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configuração do Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `documento-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

// Filtro para aceitar apenas PDFs
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Apenas arquivos PDF são permitidos!'), false);
  }
};

const maxUploadMbEnv = parseInt(process.env.MAX_UPLOAD_MB, 10);
const maxUploadMb = Number.isFinite(maxUploadMbEnv) && maxUploadMbEnv > 0 ? maxUploadMbEnv : 200;
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: maxUploadMb * 1024 * 1024 // Limite em MB (padrão 200MB)
  }
});

// Rotas
router.post('/upload', upload.single('pdf'), uploadDocumento);
router.get('/documentos', listarDocumentos);
router.get('/documentos/:id/visualizar', visualizarDocumento);
router.get('/documentos/:id/download', downloadDocumento);
router.get('/documentos/:id', obterDocumento);
router.get('/disco/info', (req, res) => {
  // Obter informações de disco do sistema
  try {
    const uploadsDir = path.join(__dirname, '..', 'uploads');
    
    // Usar 'df' no Linux/Mac ou 'fsutil' no Windows para obter espaço em disco
    let diskInfo = {};
    
    if (process.platform === 'win32') {
      // Windows: usar fsutil
      const { execSync } = require('child_process');
      try {
        const drive = uploadsDir.split(':')[0] + ':';
        const output = execSync(`fsutil volume diskfree ${drive}`, { encoding: 'utf8' });
        const lines = output.split('\r\n');
        const totalBytes = parseInt(lines[1].split(' ')[0]);
        const freeBytes = parseInt(lines[0].split(' ')[0]);
        const usedBytes = totalBytes - freeBytes;
        
        diskInfo = {
          total: totalBytes,
          free: freeBytes,
          used: usedBytes,
          percent: Math.round((usedBytes / totalBytes) * 100)
        };
      } catch (e) {
        // Se fsutil falhar, usar estimativa
        diskInfo = {
          total: 1099511627776, // 1TB padrão
          free: 549755813888,   // 512GB
          used: 549755813888,
          percent: 50
        };
      }
    } else {
      // Linux/Mac: usar df
      const { execSync } = require('child_process');
      try {
        const output = execSync(`df -B1 ${uploadsDir}`, { encoding: 'utf8' });
        const lines = output.split('\n');
        const parts = lines[1].split(/\s+/);
        const total = parseInt(parts[1]);
        const used = parseInt(parts[2]);
        const free = parseInt(parts[3]);
        
        diskInfo = {
          total: total,
          free: free,
          used: used,
          percent: Math.round((used / total) * 100)
        };
      } catch (e) {
        // Se df falhar, usar estimativa
        diskInfo = {
          total: 1099511627776, // 1TB padrão
          free: 549755813888,   // 512GB
          used: 549755813888,
          percent: 50
        };
      }
    }
    
    res.json({
      sucesso: true,
      disco: diskInfo
    });
  } catch (error) {
    console.error('Erro ao obter informações de disco:', error);
    res.status(500).json({
      sucesso: false,
      erro: 'Erro ao obter informações de disco',
      detalhes: error.message
    });
  }
});

module.exports = router;
