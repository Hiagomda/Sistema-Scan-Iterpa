# 🚀 Guia Rápido - Subir Projeto no GitHub

Siga os passos abaixo para colocar seu projeto no GitHub.

---

## 📝 Passo 1: Criar Repositório no GitHub

1. Acesse: https://github.com/new
2. Preencha:
   - **Repository name:** `scan-system` (ou outro nome)
   - **Description:** Sistema de gerenciamento de documentos PDF com OCR
   - **Visibility:** Private (recomendado) ou Public
   - ❌ **NÃO** marque "Add a README file"
   - ❌ **NÃO** marque "Add .gitignore"
3. Clique em **"Create repository"**
4. **Copie a URL** que aparece (ex: `https://github.com/seu-usuario/scan-system.git`)

---

## 💻 Passo 2: Executar Comandos no Terminal

Copie e execute os comandos abaixo **UM POR VEZ** no PowerShell:

```powershell
# 1. Ir para a pasta do projeto
cd C:\Users\hmaraujo\Desktop\Scan

# 2. Inicializar repositório Git
git init

# 3. Adicionar todos os arquivos
git add .

# 4. Fazer primeiro commit
git commit -m "Initial commit - Sistema de Scan de Documentos"

# 5. Renomear branch para main
git branch -M main

# 6. Adicionar repositório remoto (SUBSTITUA pela sua URL!)
git remote add origin https://github.com/SEU-USUARIO/scan-system.git

# 7. Enviar para o GitHub
git push -u origin main
```

### 🔑 Se pedir credenciais:

**Username:** seu-usuario-github  
**Password:** Use um **Personal Access Token** (não a senha!)

**Como criar token:**
1. GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Generate new token → Marque `repo` → Generate token
3. Copie o token e use como senha

---

## ⚙️ Passo 3: Configurar GitHub Actions (Opcional)

Para deploy automático, configure os **Secrets**:

1. No seu repositório GitHub: **Settings** → **Secrets and variables** → **Actions**
2. Clique em **"New repository secret"** e adicione:

| Nome | Valor | Descrição |
|------|-------|-----------|
| `SERVER_HOST` | `192.168.1.100` | IP do servidor Windows |
| `SERVER_USER` | `Administrator` | Usuário do Windows |
| `SERVER_PASSWORD` | `sua-senha` | Senha do servidor |

3. Salve cada secret

---

## ✅ Verificar se funcionou:

1. Acesse seu repositório no GitHub
2. Você deve ver todos os arquivos lá
3. Na aba **Actions** você verá o workflow (se configurou)

---

## 🔄 Próximos commits (depois do primeiro):

```powershell
# Fazer alterações no código...

git add .
git commit -m "Descrição das mudanças"
git push

# ✅ Deploy automático acontece!
```

---

## ❌ Problemas Comuns:

### Erro: "remote origin already exists"
```powershell
git remote remove origin
git remote add origin https://github.com/SEU-USUARIO/scan-system.git
```

### Erro: "failed to push some refs"
```powershell
git pull origin main --rebase
git push -u origin main
```

### Erro de autenticação
- Use **Personal Access Token** ao invés da senha
- Configure Git Credential Manager

---

## 🎯 Resumo Rápido:

```powershell
cd C:\Users\hmaraujo\Desktop\Scan
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/REPO.git
git push -u origin main
```

**Pronto! Projeto no ar!** 🎉
