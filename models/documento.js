const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Documento = sequelize.define('Documento', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nome: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  protocolo: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true
    }
  },
  data_entrada: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    validate: {
      isDate: true
    }
  },
  interessados: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  assunto: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  municipio: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  uploaded_by: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Usuário que fez o upload do documento'
  },
  arquivo_pdf: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'Caminho do arquivo PDF no servidor (legado)'
  },
  arquivo_blob: {
    type: DataTypes.BLOB('long'),
    allowNull: true,
    comment: 'Arquivo PDF armazenado em binário (bytea)'
  },
  texto_extraido: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Texto extraído via OCR do PDF'
  },
  tamanho_arquivo: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Tamanho do arquivo em bytes'
  }
}, {
  tableName: 'documentos',
  timestamps: true,
  createdAt: 'criado_em',
  updatedAt: 'atualizado_em'
});

module.exports = Documento;
