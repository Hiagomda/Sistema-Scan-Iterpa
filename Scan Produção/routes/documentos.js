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
  visualizarDocumento,
  excluirDocumento,
  estatisticasDocumentos
} = require('../controllers/documentoController');
const { autorizarRoles } = require('../middleware/auth');

const router = express.Router();

// Usar armazenamento em disco temporário para arquivos grandes
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}-${file.originalname}`);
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
// Aumentar padrão para 2GB (2048MB) para suportar documentos muito grandes, mas permitir override por env
const maxUploadMb = Number.isFinite(maxUploadMbEnv) && maxUploadMbEnv > 0 ? maxUploadMbEnv : 2048;
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: maxUploadMb * 1024 * 1024 // Limite em MB (padrão 200MB)
  }
});

// Rotas
router.post('/upload', upload.single('pdf'), uploadDocumento);
router.get('/', listarDocumentos);
router.get('/estatisticas', estatisticasDocumentos);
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

// Rotas com parâmetro de ID (devem vir por último para não conflitar com outras rotas)
router.get('/:id/visualizar', visualizarDocumento);
router.get('/:id/download', downloadDocumento);
router.get('/:id', obterDocumento);
router.delete('/:id', autorizarRoles('admin'), excluirDocumento);

module.exports = router;
