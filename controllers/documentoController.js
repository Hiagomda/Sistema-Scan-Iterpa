const Documento = require('../models/documento');
const Tesseract = require('tesseract.js');
const path = require('path');
const fs = require('fs');

// Upload de documento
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
      // Remover arquivo se a validação falhar
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ 
        erro: 'Campos obrigatórios: nome, protocolo, data_entrada, assunto, municipio' 
      });
    }

    // Verificar se o protocolo já existe
    const documentoExistente = await Documento.findOne({ 
      where: { protocolo } 
    });

    if (documentoExistente) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ 
        erro: 'Já existe um documento com este protocolo' 
      });
    }

    // Preparar dados do documento
    const dadosDocumento = {
      nome,
      protocolo,
      data_entrada,
      interessados: req.body.interessados || null,
      assunto,
      municipio,
      arquivo_pdf: req.file.path,
      tamanho_arquivo: req.file.size,
      texto_extraido: null
    };

    // Executar OCR se solicitado 
    if (req.query.ocr === 'true') {
      try {
        console.log('🔍 Iniciando OCR do documento...');
        
        const { data: { text } } = await Tesseract.recognize(
          req.file.path,
          'por',
          {
            logger: info => console.log(info.status, info.progress)
          }
        );
        
        dadosDocumento.texto_extraido = text;
        console.log('✅ OCR concluído com sucesso!');
      } catch (ocrError) {
        console.error('⚠️ Erro no OCR (documento será salvo sem texto extraído):', ocrError.message);
      }
    }

    // Salvar documento no banco de dados
    const documento = await Documento.create(dadosDocumento);

    res.status(201).json({
      mensagem: 'Documento cadastrado com sucesso!',
      documento: {
        id: documento.id,
        nome: documento.nome,
        protocolo: documento.protocolo,
        data_entrada: documento.data_entrada,
        interessados: documento.interessados,
        assunto: documento.assunto,
        municipio: documento.municipio,
        tamanho_arquivo: documento.tamanho_arquivo,
        tem_texto_extraido: !!documento.texto_extraido,
        criado_em: documento.criado_em
      }
    });

  } catch (error) {
    console.error(' Erro ao fazer upload do documento:', error);
    
    // Remover arquivo em caso de erro
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({ 
      erro: 'Erro ao processar documento',
      detalhes: error.message 
    });
  }
};

// Listar todos os documentos
const listarDocumentos = async (req, res) => {
  try {
    const { 
      municipio, 
      protocolo, 
      data_inicio, 
      data_fim,
      limite = 50,
      pagina = 1
    } = req.query;

    // Construir filtros
    const where = {};
    
    if (municipio) {
      where.municipio = municipio;
    }
    
    if (protocolo) {
      where.protocolo = { [require('sequelize').Op.like]: `%${protocolo}%` };
    }
    
    if (data_inicio || data_fim) {
      where.data_entrada = {};
      if (data_inicio) {
        where.data_entrada[require('sequelize').Op.gte] = data_inicio;
      }
      if (data_fim) {
        where.data_entrada[require('sequelize').Op.lte] = data_fim;
      }
    }

    // Calcular offset para paginação
    const offset = (parseInt(pagina) - 1) * parseInt(limite);

    const { count, rows: documentos } = await Documento.findAndCountAll({
      where,
      limit: parseInt(limite),
      offset,
      order: [['data_entrada', 'DESC'], ['criado_em', 'DESC']],
      attributes: { 
        exclude: ['texto_extraido'] // Não retornar texto completo na listagem
      }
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
        tamanho_arquivo: doc.tamanho_arquivo,
        tem_texto_extraido: !!doc.texto_extraido,
        criado_em: doc.criado_em,
        atualizado_em: doc.atualizado_em
      }))
    });

  } catch (error) {
    console.error(' Erro ao listar documentos:', error);
    res.status(500).json({ 
      erro: 'Erro ao buscar documentos',
      detalhes: error.message 
    });
  }
};

// Obter documento específico por ID
const obterDocumento = async (req, res) => {
  try {
    const { id } = req.params;
    
    const documento = await Documento.findByPk(id);
    
    if (!documento) {
      return res.status(404).json({ 
        erro: 'Documento não encontrado' 
      });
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
        arquivo_pdf: documento.arquivo_pdf,
        tamanho_arquivo: documento.tamanho_arquivo,
        texto_extraido: documento.texto_extraido,
        criado_em: documento.criado_em,
        atualizado_em: documento.atualizado_em
      }
    });

  } catch (error) {
    console.error(' Erro ao obter documento:', error);
    res.status(500).json({ 
      erro: 'Erro ao buscar documento',
      detalhes: error.message 
    });
  }
};

// Download do arquivo PDF
const downloadDocumento = async (req, res) => {
  try {
    const { id } = req.params;
    
    const documento = await Documento.findByPk(id);
    
    if (!documento) {
      return res.status(404).json({ 
        erro: 'Documento não encontrado' 
      });
    }

    const caminhoArquivo = path.resolve(documento.arquivo_pdf);
    
    if (!fs.existsSync(caminhoArquivo)) {
      return res.status(404).json({ 
        erro: 'Arquivo PDF não encontrado no servidor' 
      });
    }

    res.download(caminhoArquivo, `${documento.nome}.pdf`);

  } catch (error) {
    console.error(' Erro ao fazer download do documento:', error);
    res.status(500).json({ 
      erro: 'Erro ao fazer download',
      detalhes: error.message 
    });
  }
};

// Visualizar PDF (sem fazer download)
const visualizarDocumento = async (req, res) => {
  try {
    const { id } = req.params;
    
    const documento = await Documento.findByPk(id);
    
    if (!documento) {
      return res.status(404).json({ 
        erro: 'Documento não encontrado' 
      });
    }

    const caminhoArquivo = path.resolve(documento.arquivo_pdf);
    
    if (!fs.existsSync(caminhoArquivo)) {
      return res.status(404).json({ 
        erro: 'Arquivo PDF não encontrado no servidor' 
      });
    }

    res.contentType('application/pdf');
    res.sendFile(caminhoArquivo);

  } catch (error) {
    console.error(' Erro ao visualizar documento:', error);
    res.status(500).json({ 
      erro: 'Erro ao visualizar documento',
      detalhes: error.message 
    });
  }
};

module.exports = {
  uploadDocumento,
  listarDocumentos,
  obterDocumento,
  downloadDocumento,
  visualizarDocumento
};
