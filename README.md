# GED ITERPA

Sistema interno de gestão eletrônica de documentos do Instituto de Terras do Pará (ITERPA).
Guarda PDFs digitalizados (título de terra, processos e afins), com login, consulta e auditoria.

## Stack

- Backend: Node.js / Express + Sequelize + MariaDB
- Front: páginas em `public/` (login, app, cadastro)

## Subindo local (Windows / PowerShell)

1. `npm install`
2. Copie `.env.example` para `.env` e ajuste:
   - `PORT` (padrão 3000)
   - `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
   - `MAX_UPLOAD_MB`, `MAX_BLOB_MB`
3. Seed do admin: `node seed-usuarios.js`
4. Subir: `$env:PORT=3000; npm start`
5. Abrir:
   - `http://localhost:3000/login`
   - `http://localhost:3000/app` (precisa estar logado)

## Autenticação

- `POST /auth/login` — autentica e cria sessão/cookie
- `POST /auth/logout`
- `GET /auth/me`
- Em produção: defina `JWT_SECRET`, use HTTPS e troque a senha do seed

## Documentos

- `GET /documentos` — lista
- `POST /documentos/upload` — envia PDF
- `GET /documentos/:id` — metadados
- `GET /documentos/:id/download`
- `GET /documentos/:id/visualizar`
- `DELETE /documentos/:id` — só admin
- `GET /logs` — auditoria (admin)

## Armazenamento

O sistema consulta `max_allowed_packet` no MariaDB.
Se o arquivo couber, grava em `arquivo_blob`; senão, salva em `uploads/` e guarda o caminho em `arquivo_pdf`.

## Auditoria

Eventos vão para `logs/system.log` (JSON por linha): upload, download, visualização, exclusão e erros.

## Scripts úteis

- `node seed-usuarios.js` — cria admin
- `node scripts/ensure_admin.js`
- `node scripts/list_users.js`
- `node scripts/check_db_limits.js`
- `node scripts/set_max_allowed_packet.js`
- `node scripts/add_role_column.js`

## Problemas comuns

- Usuário com barra invertida no nome: o seed pode criar `.\admin`. Em JS use `'.\\admin'`.
- `Packet too large`: aumente `max_allowed_packet` ou deixe cair para disco.
- Cookie JWT: sirva front e API na mesma origem (porta 3000 ajuda).
- **401**: cookie/token não enviado — use `credentials: 'same-origin'` no front
