const Documento = require('../models/documento');
const Tesseract = require('tesseract.js');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { sequelize } = require('../config/database');
const { Op } = require('sequelize');
const { appendSystemLog } = require('../utils/systemLog');

// Helper seguro para remover arquivos temporários da pasta uploads
const safeUnlink = (p) => {
  try {
    if (p && fs.existsSync(p)) {
      fs.unlinkSync(p);
    }
  } catch (e) {
    // ignorar erros de remoção
  }
};

// Upload de documento - FORÇADO 100% PARA BANCO DE DADOS (BLOB)
const uploadDocumento = async (req, res) => {
  try {
    // Validar se o arquivo foi enviado
    if (!req.file) {
      return res.status(400).json({ 
        erro: 'Nenhum arquivo PDF foi enviado' 
      });
    }

    // Validar campos obrigatórios
    const { nome, protocolo, data_entrada, assunto, municipio } = req.body;
    
    if (!nome || !protocolo || !data_entrada || !assunto || !municipio) {
      safeUnlink(req.file && req.file.path);
      return res.status(400).json({ 
        erro: 'Campos obrigatórios: nome, protocolo, data_entrada, assunto, municipio' 
      });
    }

    // Verificar se o protocolo já existe
    const documentoExistente = await Documento.findOne({ 
      where: { protocolo } 
    });

    if (documentoExistente) {
      safeUnlink(req.file && req.file.path);
      return res.status(400).json({ 
        erro: 'Já existe um documento com este protocolo' 
      });
    }

    // Validar formato da data
    if (isNaN(Date.parse(data_entrada))) {
      safeUnlink(req.file && req.file.path);
      return res.status(400).json({ erro: 'data_entrada inválida. Use formato YYYY-MM-DD.' });
    }

    // Extrair os bytes do arquivo enviado
    let fileBuffer = null;
    let uploadedPath = req.file.path || (req.file.destination && req.file.filename ? path.join(req.file.destination, req.file.filename) : null);

    try {
      if (req.file.buffer) {
        fileBuffer = Buffer.isBuffer(req.file.buffer) ? req.file.buffer : Buffer.from(req.file.buffer);
      } else if (uploadedPath && fs.existsSync(uploadedPath)) {
        fileBuffer = fs.readFileSync(uploadedPath);
      }
    } catch (readErr) {
      safeUnlink(uploadedPath);
      return res.status(400).json({ erro: 'Erro ao ler o arquivo enviado', detalhes: readErr.message });
    }

    if (!fileBuffer) {
      safeUnlink(uploadedPath);
      return res.status(400).json({ erro: 'Arquivo inválido ou corrompido' });
    }

    const tamanhoArquivo = fileBuffer.length;

    // Definições para salvar sempre na BD
    const dadosDocumento = {
      nome,
      protocolo,
      data_entrada,
      interessados: req.body.interessados || null,
      assunto,
      municipio,
      uploaded_by: req.user?.username || null,
      arquivo_pdf: null, // Sempre nulo: não guardamos mais caminho em disco
      arquivo_blob: fileBuffer, // Guardar os bytes diretamente aqui
      tamanho_arquivo: tamanhoArquivo,
      texto_extraido: null
    };

    // Executar OCR se solicitado
    if (req.query.ocr === 'true') {
      try {
        console.log('🔍 Iniciando OCR do documento...');
        let tempPath = null;
        if (req.file && req.file.buffer) {
          tempPath = path.join(os.tmpdir(), `scan-ocr-${Date.now()}.pdf`);
          fs.writeFileSync(tempPath, req.file.buffer);
        }

        const srcForOcr = tempPath || uploadedPath || (req.file && req.file.path);
        if (!srcForOcr) throw new Error('Arquivo para OCR não disponível');

        const { data: { text } } = await Tesseract.recognize(
          srcForOcr,
          'por',
          { logger: info => console.log(info.status, info.progress) }
        );

        dadosDocumento.texto_extraido = text;
        console.log('✅ OCR concluído com sucesso!');

        if (tempPath) try { fs.unlinkSync(tempPath); } catch(e) {}
      } catch (ocrError) {
        console.error('⚠️ Erro no OCR (salvando sem texto extraído):', ocrError.message);
      }
    }

    // Inserir no MariaDB
    let documento;
    try {
      documento = await Documento.create(dadosDocumento);
    } catch (dbErr) {
      const msg = dbErr && dbErr.message ? dbErr.message : '';
      if (msg.includes('Packet for query is too large') || msg.includes('Data too long') || msg.includes('ER_NET_PACKET_TOO_LARGE') || msg.includes('ER_DATA_TOO_LONG')) {
        return res.status(413).json({ 
          erro: 'Arquivo muito grande para a configuração atual do MariaDB.', 
          detalhes: 'Certifique-se de aumentar o parâmetro "max_allowed_packet" para pelo menos 500M ou 1000M no arquivo de configuração do MariaDB.' 
        });
      }
      throw dbErr;
    }

    // Como salvamos com sucesso na BD, apagamos sempre o arquivo da pasta temporária
    safeUnlink(uploadedPath || (req.file && req.file.path));

    try {
      appendSystemLog({
        level: 'info',
        event: 'document.upload',
        message: 'Documento enviado com sucesso (Banco de Dados)',
        user: req.user?.username || null,
        documento_id: documento.id,
        documento_nome: documento.nome,
        detalhes: { protocolo: documento.protocolo, tamanho_arquivo: documento.tamanho_arquivo }
      });
    } catch (e) {}

    res.status(201).json({
      mensagem: 'Documento cadastrado com sucesso no banco de dados!',
      documento: {
        id: documento.id,
        nome: documento.nome,
        protocolo: documento.protocolo,
        data_entrada: documento.data_entrada,
        interessados: documento.interessados,
        assunto: documento.assunto,
        municipio: documento.municipio,
        uploaded_by: documento.uploaded_by,
        tamanho_arquivo: documento.tamanho_arquivo,
        tem_texto_extraido: !!documento.texto_extraido,
        criado_em: documento.criado_em
      }
    });

  } catch (error) {
    console.error(' Erro ao fazer upload do documento:', error);
    try {
      appendSystemLog({
        level: 'error',
        event: 'document.upload_error',
        message: 'Erro ao processar documento',
        user: req.user?.username || null,
        detalhes: { erro: error && error.message ? error.message : 'desconhecido', protocolo: req.body?.protocolo || null }
      });
    } catch (e) {}

    safeUnlink(req.file && req.file.path);

    if (error && error.name === 'SequelizeValidationError') {
      const detalhes = error.errors ? error.errors.map(e => ({ campo: e.path, mensagem: e.message })) : [{ mensagem: error.message }];
      return res.status(400).json({ erro: 'Erro de validação', detalhes });
    }

    res.status(500).json({ 
      erro: 'Erro ao processar documento',
      detalhes: error && error.message ? error.message : 'Erro desconhecido'
    });
  }
};

// Listar todos os documentos
const listarDocumentos = async (req, res) => {
  try {
    const { nome, municipio, protocolo, limite = 50, pagina = 1 } = req.query;

    const where = {};
    if (nome) {
      where.nome = { [Op.like]: `%${nome}%` };
    }
    if (municipio) {
      where.municipio = municipio;
    }
    if (protocolo) {
      where.protocolo = { [Op.like]: `%${protocolo}%` };
    }

    const offset = (parseInt(pagina) - 1) * parseInt(limite);

    const { count, rows: documentos } = await Documento.findAndCountAll({
      where,
      limit: parseInt(limite),
      offset,
      order: [['data_entrada', 'DESC'], ['criado_em', 'DESC']],
      attributes: { exclude: ['texto_extraido', 'arquivo_blob'] } // Otimizar trazendo apenas metadados
    });

    res.json({
      total: count,
      pagina: parseInt(pagina),
      limite: parseInt(limite),
      total_paginas: Math.ceil(count / parseInt(limite)),
      documentos: documentos.map(doc => ({
        id: doc.id,
        nome: doc.nome,
        protocolo: doc.protocolo,
        data_entrada: doc.data_entrada,
        interessados: doc.interessados,
        assunto: doc.assunto,
        municipio: doc.municipio,
        uploaded_by: doc.uploaded_by,
        tamanho_arquivo: doc.tamanho_arquivo,
        tem_texto_extraido: !!doc.texto_extraido,
        criado_em: doc.criado_em,
        atualizado_em: doc.atualizado_em
      }))
    });

  } catch (error) {
    console.error(' Erro ao listar documentos:', error);
    res.status(500).json({ erro: 'Erro ao buscar documentos', detalhes: error.message });
  }
};

// Obter documento específico por ID
const obterDocumento = async (req, res) => {
  try {
    const { id } = req.params;
    const documento = await Documento.findByPk(id, {
      attributes: { exclude: ['arquivo_blob'] } // Otimizar memória
    });
    
    if (!documento) {
      return res.status(404).json({ erro: 'Documento não encontrado' });
    }

    res.json({
      documento: {
        id: documento.id,
        nome: documento.nome,
        protocolo: documento.protocolo,
        data_entrada: documento.data_entrada,
        interessados: documento.interessados,
        assunto: documento.assunto,
        municipio: documento.municipio,
        uploaded_by: documento.uploaded_by,
        tamanho_arquivo: documento.tamanho_arquivo,
        texto_extraido: documento.texto_extraido,
        criado_em: documento.criado_em,
        atualizado_em: documento.atualizado_em
      }
    });

  } catch (error) {
    console.error(' Erro ao obter documento:', error);
    res.status(500).json({ erro: 'Erro ao buscar documento', detalhes: error.message });
  }
};

// Download do arquivo PDF diretamente do Banco de Dados
const downloadDocumento = async (req, res) => {
  try {
    const { id } = req.params;
    const documento = await Documento.findByPk(id);
    
    if (!documento) {
      return res.status(404).json({ erro: 'Documento não encontrado' });
    }

    if (!documento.arquivo_blob) {
      return res.status(400).json({ erro: 'Este documento não possui arquivo binário (BLOB) armazenado.' });
    }

    try {
      appendSystemLog({
        level: 'info',
        event: 'document.download',
        message: 'Documento baixado (banco)',
        user: req.user?.username || null,
        documento_id: documento.id,
        documento_nome: documento.nome
      });
    } catch (e) {}

    res.setHeader('Content-Disposition', `attachment; filename="${documento.nome}.pdf"`);
    res.contentType('application/pdf');
    return res.send(documento.arquivo_blob);

  } catch (error) {
    console.error(' Erro ao fazer download do documento:', error);
    res.status(500).json({ erro: 'Erro ao fazer download', detalhes: error.message });
  }
};

// Visualizar PDF diretamente do Banco de Dados
const visualizarDocumento = async (req, res) => {
  try {
    const { id } = req.params;
    const documento = await Documento.findByPk(id);
    
    if (!documento) {
      return res.status(404).json({ erro: 'Documento não encontrado' });
    }

    if (!documento.arquivo_blob) {
      return res.status(400).json({ erro: 'Este documento não possui arquivo binário (BLOB) armazenado.' });
    }

    try {
      appendSystemLog({
        level: 'info',
        event: 'document.view',
        message: 'Documento visualizado (banco)',
        user: req.user?.username || null,
        documento_id: documento.id,
        documento_nome: documento.nome
      });
    } catch (e) {}

    res.contentType('application/pdf');
    return res.send(documento.arquivo_blob);

  } catch (error) {
    console.error(' Erro ao visualizar documento:', error);
    res.status(500).json({ erro: 'Erro ao visualizar documento', detalhes: error.message });
  }
};

// Excluir Documento do Banco de Dados
const excluirDocumento = async (req, res) => {
  try {
    const { id } = req.params;
    const documento = await Documento.findByPk(id);
    
    if (!documento) {
      return res.status(404).json({ erro: 'Documento não encontrado' });
    }

    await documento.destroy();

    try {
      appendSystemLog({
        level: 'info',
        event: 'document.delete',
        message: 'Documento excluído',
        user: req.user?.username || null,
        documento_id: documento.id,
        documento_nome: documento.nome
      });
    } catch (e) {}

    res.json({ mensagem: 'Documento excluído com sucesso' });
  } catch (error) {
    try {
      appendSystemLog({
        level: 'error',
        event: 'document.delete_error',
        message: 'Erro ao excluir documento',
        user: req.user?.username || null,
        detalhes: { erro: error && error.message ? error.message : 'desconhecido' }
      });
    } catch (e) {}
    res.status(500).json({ erro: 'Erro ao excluir documento', detalhes: error.message });
  }
};

// Estatísticas adaptadas para focar no volume de dados da BD
const  estatisticasDocumentos = async (req, res) => {
  try {
    const totalDocumentos = await Documento.count();

    const [storageRows] = await sequelize.query(`
      SELECT
        COALESCE(SUM(OCTET_LENGTH(arquivo_blob)), 0) AS bytes_usados,
        COALESCE(SUM(CASE WHEN arquivo_blob IS NOT NULL THEN 1 ELSE 0 END), 0) AS com_blob
      FROM documentos
    `);

    const bytesUsados = Number(storageRows?.[0]?.bytes_usados || 0);
    
    const [diskRows] = await sequelize.query(`
      SELECT COALESCE(SUM(DATA_LENGTH + INDEX_LENGTH), 0) AS total_bytes
      FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE()
    `);

    const totalBanco = Number(diskRows?.[0]?.total_bytes || 0);

    res.json({
      total_documentos: totalDocumentos,
      storage: {
        bytes_usados_blobs: bytesUsados,
        total_banco_estimado: totalBanco,
        documentos_no_banco: Number(storageRows?.[0]?.com_blob || 0)
      }
    });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao calcular estatísticas', detalhes: error.message });
  }
};

module.exports = {
  uploadDocumento,
  listarDocumentos,
  obterDocumento,
  downloadDocumento,
  visualizarDocumento,
  excluirDocumento,
  estatisticasDocumentos
};