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
  arquivo_pdf: {
    type: DataTypes.STRING(500),
    allowNull: false,
    comment: 'Caminho do arquivo PDF no servidor'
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
