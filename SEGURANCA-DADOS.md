# 🔒 Guia de Segurança dos Dados

## ✅ Seus dados estão PROTEGIDOS!

### 📂 Onde ficam os arquivos importantes:

#### 1. **PDFs Enviados** 
- **Local no servidor:** `C:\Apps\scan-system\uploads\`
- **No Docker:** Volume bind mount `./uploads:/app/uploads`
- **Proteção:** ✅ Os arquivos ficam no HOST, não no container
- **Durante deploy:** ✅ NUNCA são apagados ou sobrescritos

#### 2. **Banco de Dados PostgreSQL**
- **Local:** Volume Docker persistente `postgres_data`
- **Proteção:** ✅ Volume nomeado, persiste entre deploys
- **Durante deploy:** ✅ Dados mantidos mesmo com `docker-compose down`

---

## 🛡️ Proteções Implementadas:

### 1. **Volumes Persistentes (Configurado)**
```yaml
volumes:
  - ./uploads:/app/uploads        # Arquivos PDF
  - postgres_data:/var/lib/postgresql/data  # Banco de dados
```

✅ **Isso significa:** Os dados ficam FORA do container e nunca são deletados

### 2. **.dockerignore Criado**
- Garante que a pasta `uploads/` não seja copiada durante build
- Os arquivos do servidor permanecem intocados

### 3. **.gitignore Configurado**
- PDFs nunca vão para o Git (são grandes demais)
- Somente metadados no banco de dados

### 4. **Backup Automático**
Script `backup.ps1` faz backup de:
- ✅ Todos os PDFs da pasta uploads
- ✅ Banco de dados completo
- ✅ Configurações (.env)

---

## 🚀 Segurança Durante Deploy:

### ❌ O que NUNCA acontece:
- ❌ Pasta uploads não é deletada
- ❌ Banco de dados não é perdido
- ❌ Arquivos não são sobrescritos

### ✅ O que acontece durante deploy:
1. Código da aplicação é atualizado
2. Container é recriado
3. **Volumes permanecem intactos**
4. Aplicação reconecta aos mesmos dados

---

## 📋 Comandos Seguros:

### ✅ SEGURO - Rebuild da aplicação
```powershell
docker-compose down
docker-compose up -d --build
```
- Container é deletado
- **Dados permanecem**

### ⚠️ CUIDADO - Remover volumes
```powershell
docker-compose down -v  # ← NÃO USE ISSO!
```
- O `-v` remove os volumes
- **Só use para reset completo em desenvolvimento**

### ✅ SEGURO - Limpeza de imagens antigas
```powershell
docker system prune -f  # Remove apenas imagens não usadas
```

---

## 💾 Estratégia de Backup:

### Backup Automático Diário
```powershell
# Já configurado no health-check.ps1
# Executa todo dia às 2h da manhã
# Mantém últimos 7 dias
```

### Backup Manual
```powershell
.\deploy\backup.ps1
```

### Restaurar Backup
```powershell
.\deploy\restore.ps1 -BackupFile "caminho\do\backup.zip"
```

---

## 🔐 Checklist de Segurança:

- [x] ✅ Uploads em volume bind mount (não no container)
- [x] ✅ Banco de dados em volume nomeado
- [x] ✅ .dockerignore configurado
- [x] ✅ .gitignore configurado (PDFs não vão pro Git)
- [x] ✅ Backup automático configurado
- [x] ✅ Health check monitora integridade
- [x] ✅ Restart automático se app cair

---

## 🔍 Verificar Integridade dos Dados:

### Ver arquivos no servidor:
```powershell
# No servidor
cd C:\Apps\scan-system\uploads
ls
```

### Ver dados no banco:
```powershell
# No servidor
docker exec -it scan_postgres psql -U scan_user scan_documents -c "SELECT COUNT(*) FROM documentos;"
```

### Verificar volumes Docker:
```powershell
docker volume ls
docker volume inspect scan-system_postgres_data
```

---

## ⚡ Cenários de Desastre:

### Servidor cai/reinicia
- ✅ Docker Desktop inicia automaticamente
- ✅ Containers sobem com `restart: always`
- ✅ Dados intactos

### Deploy com erro
- ✅ Rollback: `git checkout HEAD~1 && docker-compose up -d --build`
- ✅ Dados permanecem

### Acidentalmente deletou container
- ✅ `docker-compose up -d`
- ✅ Dados reconectados automaticamente

### HD cheio
- ✅ Health check detecta
- ✅ Limpa imagens antigas automaticamente

### Precisa migrar servidor
1. Fazer backup: `.\deploy\backup.ps1`
2. Copiar backup para novo servidor
3. Restaurar: `.\deploy\restore.ps1 -BackupFile backup.zip`

---

## 📊 Monitoramento:

### Logs de backup:
```powershell
Get-Content C:\Backups\scan-system\backup.log
```

### Espaço usado:
```powershell
# Ver tamanho da pasta uploads
(Get-ChildItem C:\Apps\scan-system\uploads -Recurse | Measure-Object -Property Length -Sum).Sum / 1GB

# Ver tamanho do volume do banco
docker system df -v
```

---

## 🎯 Resumo:

### ✅ O QUE ESTÁ PROTEGIDO:
- 📄 Todos os PDFs enviados
- 🗄️ Banco de dados completo
- ⚙️ Configurações

### ✅ QUANDO FAZER BACKUP:
- 📅 Automaticamente todo dia
- 🔧 Antes de grandes mudanças
- 📤 Antes de migrar servidor

### ✅ ONDE FICAM OS BACKUPS:
- 💾 `C:\Backups\scan-system\`
- 📦 Compactados em .zip
- 🕐 Últimos 7 dias mantidos

---

**🔒 Conclusão: Seus dados estão completamente seguros! Deploy não afeta arquivos existentes.**
