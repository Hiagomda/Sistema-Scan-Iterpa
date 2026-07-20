# 🔐 Sistema de Autenticação - Documentação

## Fluxo de Segurança

O sistema agora possui autenticação JWT obrigatória:

1. **Home (`/`)** → Redireciona automaticamente para `/login`
2. **Login (`/login`)** → Frontend Next.js da pasta `Login/`
3. **APIs protegidas** → Requerem token JWT válido

## Endpoints de Autenticação

### 1. Login - POST `/auth/login`
Autentica um usuário e retorna um token JWT.

**Request:**
```bash
POST /auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "123456"
}
```

**Response (200 OK):**
```json
{
  "mensagem": "Login realizado com sucesso",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "id": 1,
    "username": "admin",
    "email": "admin@scan.local"
  }
}
```

### 2. Validar Token - GET `/auth/validate`
Verifica se um token JWT é válido.

**Request:**
```bash
GET /auth/validate
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "valido": true,
  "usuario": {
    "id": 1,
    "username": "admin",
    "email": "admin@scan.local"
  }
}
```

### 3. Logout - POST `/auth/logout`
Logout do lado do cliente (token invalidado no navegador).

**Request:**
```bash
POST /auth/logout
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "mensagem": "Logout realizado com sucesso"
}
```

## Credenciais Padrão

Dois usuários estão pré-configurados (em `routes/auth.js`):

| Username | Password | Email |
|----------|----------|-------|
| `admin` | `123456` | admin@scan.local |
| `usuario` | `senha123` | usuario@scan.local |

⚠️ **Em produção:** Mude as credenciais e implemente autenticação com banco de dados.

## Usando o Token JWT

Após login, armazene o token no localStorage do navegador:

```javascript
// Ao fazer login
const response = await fetch('/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'admin', password: '123456' })
});
const data = await response.json();
localStorage.setItem('token', data.token);

// Em requisições futuras
const token = localStorage.getItem('token');
const response = await fetch('/documentos', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

## APIs Protegidas (Requerem Token)

- `POST /documentos/upload` - Upload de documento
- `GET /documentos` - Listar documentos
- `GET /documentos/:id` - Obter detalhes
- `GET /documentos/:id/download` - Download PDF
- `GET /documentos/:id/visualizar` - Visualizar PDF
- `GET /documentos/disco/info` - Informações de disco

## Segurança

✅ **Protegido contra acesso direto** - Não é possível acessar `/documentos` sem token
✅ **Redirecionamento automático** - Home redireciona para login
✅ **Token expira em 24h** - Configure `JWT_EXPIRY` em `middleware/auth.js`
✅ **JWT verificado** - Cada request valida o token no servidor

## Configuração de Produção

**Importante:** Mude as seguintes variáveis em produção:

1. **JWT_SECRET** em `middleware/auth.js`
   ```javascript
   const JWT_SECRET = process.env.JWT_SECRET || 'seu-segredo-super-secreto-mudese-em-producao';
   ```

2. **HTTPS obrigatório** - Use HTTPS em produção para proteger tokens

3. **Implemente banco de dados de usuários** - Substitua `USUARIOS_VALIDOS` por queries ao banco

4. **Adicione rate limiting** - Proteja `/auth/login` contra força bruta

## Troubleshooting

**Token expirado?** → Faça login novamente
**401 Unauthorized?** → Verifique se o token está sendo enviado no header
**Token inválido?** → Verifique se é do tipo `Bearer <token>`

---

**Desenvolvido em:** May 26, 2026
