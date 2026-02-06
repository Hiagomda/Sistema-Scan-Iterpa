# 📄 Sistema de Gerenciamento de Documentos PDF

Sistema em Node.js para receber, armazenar e gerenciar documentos PDF escaneados com suporte a OCR (reconhecimento óptico de caracteres).

## 🚀 Tecnologias

- **Node.js** com **Express.js** - API REST
- **PostgreSQL** - Banco de dados relacional
- **Sequelize** - ORM para manipulação de dados
- **Multer** - Upload de arquivos
- **Tesseract.js** - OCR para extração de texto de PDFs
- **Docker** - Containerização do PostgreSQL

## 📁 Estrutura do Projeto

```
scan-document-system/
├── config/
│   └── database.js          # Configuração do Sequelize
├── controllers/
│   └── documentoController.js  # Lógica de negócio
├── models/
│   └── documento.js         # Modelo do documento
├── routes/
│   └── documentos.js        # Rotas da API
├── uploads/                 # Armazenamento dos PDFs
├── .env.example             # Exemplo de variáveis de ambiente
├── .gitignore
├── docker-compose.yml       # Container PostgreSQL
├── package.json
├── server.js                # Servidor principal
└── README.md
```

## ⚙️ Instalação e Configuração

### 1. Clone ou navegue até o projeto

```bash
cd c:\Users\hmaraujo\Desktop\Scan
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

Copie o arquivo `.env.example` para `.env`:

```bash
copy .env.example .env
```

Edite o arquivo `.env` conforme necessário (valores padrão já funcionam com o Docker).

### 4. Inicie o banco de dados PostgreSQL com Docker

```bash
npm run docker:up
```

Ou diretamente:

```bash
docker-compose up -d
```

Aguarde alguns segundos para o banco inicializar.

### 5. Inicie o servidor

```bash
npm start
```

Para desenvolvimento com hot-reload:

```bash
npm run dev
```

O servidor estará disponível em: `http://localhost:3000`

## 📡 Endpoints da API

### 1. **POST /upload** - Upload de documento

Envia um PDF com metadados para cadastro.

**Parâmetros (form-data):**
- `pdf` (file) - Arquivo PDF (obrigatório)
- `nome` (string) - Nome do documento (obrigatório)
- `protocolo` (string) - Número do protocolo (obrigatório, único)
- `data_entrada` (date) - Data de entrada no formato YYYY-MM-DD (obrigatório)
- `assunto` (string) - Assunto do documento (obrigatório)
- `municipio` (string) - Município (obrigatório)
- `interessados` (string) - Interessados (opcional)

**Query params:**
- `ocr=true` - Ativa OCR para extrair texto do PDF

**Exemplo com cURL:**

```bash
curl -X POST http://localhost:3000/upload \
  -F "pdf=@documento.pdf" \
  -F "nome=Ofício 123/2026" \
  -F "protocolo=2026001234" \
  -F "data_entrada=2026-02-04" \
  -F "assunto=Solicitação de alvará" \
  -F "municipio=São Paulo" \
  -F "interessados=João Silva"
```

**Com OCR:**

```bash
curl -X POST "http://localhost:3000/upload?ocr=true" \
  -F "pdf=@documento.pdf" \
  -F "nome=Ofício 123/2026" \
  -F "protocolo=2026001234" \
  -F "data_entrada=2026-02-04" \
  -F "assunto=Solicitação de alvará" \
  -F "municipio=São Paulo"
```

### 2. **GET /documentos** - Listar documentos

Lista todos os documentos com paginação e filtros.

**Query params (opcionais):**
- `municipio` - Filtrar por município
- `protocolo` - Buscar por protocolo (busca parcial)
- `data_inicio` - Data inicial (YYYY-MM-DD)
- `data_fim` - Data final (YYYY-MM-DD)
- `limite` - Itens por página (padrão: 50)
- `pagina` - Número da página (padrão: 1)

**Exemplo:**

```bash
curl "http://localhost:3000/documentos?municipio=São Paulo&limite=10&pagina=1"
```

### 3. **GET /documentos/:id** - Obter documento específico

Retorna detalhes completos de um documento, incluindo texto extraído por OCR.

**Exemplo:**

```bash
curl http://localhost:3000/documentos/1
```

### 4. **GET /documentos/:id/download** - Download do PDF

Baixa o arquivo PDF original.

**Exemplo:**

```bash
curl -O http://localhost:3000/documentos/1/download
```

## 🗃️ Modelo de Dados

### Tabela: `documentos`

| Campo            | Tipo         | Descrição                           |
|------------------|--------------|-------------------------------------|
| id               | INTEGER      | Identificador único (PK)            |
| nome             | STRING(255)  | Nome do documento                   |
| protocolo        | STRING(100)  | Número do protocolo (único)         |
| data_entrada     | DATE         | Data de entrada                     |
| interessados     | TEXT         | Interessados no documento           |
| assunto          | TEXT         | Assunto do documento                |
| municipio        | STRING(100)  | Município                           |
| arquivo_pdf      | STRING(500)  | Caminho do arquivo no servidor      |
| texto_extraido   | TEXT         | Texto extraído via OCR              |
| tamanho_arquivo  | INTEGER      | Tamanho em bytes                    |
| criado_em        | TIMESTAMP    | Data de criação                     |
| atualizado_em    | TIMESTAMP    | Data da última atualização          |

## 🐳 Comandos Docker

```bash
# Iniciar container
npm run docker:up

# Parar container
npm run docker:down

# Ver logs do PostgreSQL
docker logs scan_postgres

# Acessar PostgreSQL via CLI
docker exec -it scan_postgres psql -U scan_user -d scan_documents
```

## 🔍 OCR (Tesseract.js)

O sistema possui OCR integrado e opcional. Para extrair texto de um PDF escaneado, adicione o parâmetro `?ocr=true` na rota de upload:

```bash
POST /upload?ocr=true
```

O texto extraído será salvo no campo `texto_extraido` e poderá ser consultado pelo endpoint `GET /documentos/:id`.

**Nota:** O OCR pode levar alguns segundos dependendo do tamanho do PDF. Se falhar, o documento será salvo sem o texto extraído.

## 🧪 Testando a API

Você pode testar usando:

1. **cURL** (exemplos acima)
2. **Postman** ou **Insomnia**
3. **Thunder Client** (extensão do VS Code)

### Exemplo completo de teste:

```bash
# 1. Verificar se o servidor está online
curl http://localhost:3000

# 2. Fazer upload de um documento
curl -X POST http://localhost:3000/upload \
  -F "pdf=@teste.pdf" \
  -F "nome=Documento de Teste" \
  -F "protocolo=TEST001" \
  -F "data_entrada=2026-02-04" \
  -F "assunto=Teste do sistema" \
  -F "municipio=Teste City"

# 3. Listar documentos
curl http://localhost:3000/documentos

# 4. Obter documento específico
curl http://localhost:3000/documentos/1

# 5. Baixar PDF
curl -O http://localhost:3000/documentos/1/download
```

## 📝 Scripts Disponíveis

```bash
npm start          # Inicia o servidor
npm run dev        # Inicia com nodemon (hot-reload)
npm run docker:up  # Sobe o container PostgreSQL
npm run docker:down # Derruba o container
```

## 🔒 Segurança

- Apenas arquivos PDF são aceitos (validação de MIME type)
- Tamanho máximo de arquivo: 50MB
- Protocolo deve ser único no sistema
- Validação de campos obrigatórios

## 🐛 Solução de Problemas

### Erro de conexão com o banco de dados

```bash
# Verifique se o container está rodando
docker ps

# Veja os logs do PostgreSQL
docker logs scan_postgres

# Reinicie o container
npm run docker:down
npm run docker:up
```

### Erro ao instalar dependências

Certifique-se de ter o Node.js instalado (versão 16 ou superior):

```bash
node --version
npm --version
```

## 📄 Licença

MIT

## 👨‍💻 Autor

Sistema desenvolvido para gerenciamento de documentos PDF escaneados.
