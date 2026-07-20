DOCUMENTAÇÃO

O que é
- Backend Node/Express com Sequelize + MariaDB que guarda PDFs (pode usar BLOB ou disco). Frontend é uma página simples em `public/app`.

Rodando rápido (Windows / PowerShell)
1) Instala dependências:
```powershell
npm install
```
2) Ajusta `.env` (copie `.env.example` se quiser). As principais variáveis:
- `PORT` (padrão 3000)
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `MAX_UPLOAD_MB` e `MAX_BLOB_MB` (limites)

3) Cria o usuário admin (seed):
```powershell
node seed-usuarios.js
```

4) Roda o servidor na porta 3000:
```powershell
$env:PORT=3000; npm start
```

5) Frontend (após login):
- `http://localhost:3000/login` — login
- `http://localhost:3000/app` — app (precisa estar logado)

Principais endpoints (o básico)
- `POST /auth/login` — { username, password } → cria cookie `token`
- `POST /auth/logout` — limpa cookie
- `GET /auth/me` — retorna usuário atual
- `GET /documentos` — lista documentos
- `POST /documentos/upload` — envia PDF
- `GET /documentos/:id` — metadados
- `GET /documentos/:id/download` — baixa o PDF
- `GET /documentos/:id/visualizar` — mostra o PDF
- `DELETE /documentos/:id` — apagar (somente admin)
- `GET /logs` — histórico/auditoria (admin)

Como os arquivos são guardados
- O sistema tenta descobrir se o MariaDB aceita BLOB grande (consulta `max_allowed_packet`).
- Se couber, salva como `arquivo_blob`; se não, salva arquivo em `uploads/` e o caminho fica em `arquivo_pdf`.
- Você pode controlar com `MAX_BLOB_MB` e `MAX_UPLOAD_MB`.

Auditoria (logs)
- Logs são gravados em `logs/system.log` (uma linha JSON por evento).
- Funções importantes chamam `appendSystemLog()` para registrar upload, download, visualização, exclusão e erros.
- O endpoint `/logs` retorna esses registros (só para admin).

Coisas que já deram dor de cabeça (dicas rápidas)
- Usuário com barra invertida no nome: o seed cria um `.\admin`. Em scripts JS, use `'.\\admin'` (duas barras) para representar `.\admin`.
- Se o upload der erro de `Packet too large`, aumente `max_allowed_packet` no MariaDB ou deixe o arquivo ser salvo em disco.
- Cookie e porta: para o cookie JWT funcionar sem dor, sirva frontend e backend na mesma origem (por isso deixei o padrão em 3000).

Testes rápidos
- Login (exemplo no PowerShell):
```powershell
$env:TEST_ADMIN_USERNAME='.\\admin'; $env:TEST_ADMIN_PASSWORD='it_nti1973'; node scripts/test_login.js
```
- Upload de teste (faz login e envia um PDF pequeno):
```powershell
node scripts/upload_test_fixed.js
```

Debug rápido
- 401 em `/logs` ou `/documentos`: provavelmente cookie `token` não foi enviado. Verifique `apiFetch()` (usa `credentials: 'same-origin'`).
- 413 ou `Packet too large`: o MariaDB não aceitou o BLOB. Ajeite `MAX_UPLOAD_MB` ou `max_allowed_packet`.
- Arquivo não encontrado ao abrir: cheque se `arquivo_pdf` aponta para um arquivo existindo em `uploads/`.

Quer que eu transforme isso em `README.md`, ou prefere manter `DOCUMENTATION.md` aqui? Posso também adicionar exemplos de cURL se você quiser.

— fim —
