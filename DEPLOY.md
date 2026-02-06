# 🚀 Guia de Deploy e Manutenção - Windows Server

Este guia explica como fazer deploy da aplicação em um servidor Windows e realizar manutenção remota sem precisar acessar o servidor diretamente.

## 📋 Índice

1. [Instalação Inicial no Servidor](#instalação-inicial)
2. [Deploy Manual](#deploy-manual)
3. [Deploy Automático (CI/CD)](#deploy-automático)
4. [Deploy Remoto via Webhook](#deploy-remoto-webhook)
5. [Deploy via PowerShell Remoto](#deploy-via-powershell)
6. [Backup e Restauração](#backup-e-restauração)
7. [Monitoramento](#monitoramento)
8. [Troubleshooting](#troubleshooting)

---

## 🔧 Instalação Inicial

### No Servidor Windows

1. **Primeira vez - Executar como Administrador:**

```powershell
# Clone o repositório em C:\Apps
cd C:\Apps
git clone <URL_DO_REPOSITORIO> scan-system
cd scan-system

# Execute o script de instalação
.\deploy\install-server.ps1
```

Este script irá instalar:
- ✅ Chocolatey (gerenciador de pacotes)
- ✅ Docker Desktop
- ✅ Git
- ✅ OpenSSH Server (para acesso remoto)
- ✅ Configuração de Firewall
- ✅ Tarefa agendada para monitoramento

2. **Após reiniciar o servidor, subir a aplicação:**

```powershell
cd C:\Apps\scan-system
docker-compose up -d
```

3. **Verificar status:**

```powershell
docker-compose ps
```

A aplicação estará disponível em: `http://servidor:3000`

---

## 📦 Deploy Manual

### No Servidor (via RDP/Console)

```powershell
cd C:\Apps\scan-system

# Atualizar código
git pull origin main

# Reconstruir e reiniciar
docker-compose down
docker-compose up -d --build

# Limpar imagens antigas
docker system prune -f
```

---

## 🤖 Deploy Automático (CI/CD)

### Configuração do GitHub Actions

1. **No GitHub, configure os Secrets:**
   - `Settings` → `Secrets and variables` → `Actions`
   - Adicione:
     - `SERVER_HOST`: IP do servidor Windows
     - `SERVER_USER`: Usuário do Windows (ex: Administrator)
     - `SERVER_PASSWORD`: Senha do usuário

2. **O deploy será automático:**
   - Todo push para `main` ou `production`
   - Ou manualmente via "Actions" → "Run workflow"

### Testando o Pipeline

```bash
# Do seu computador local
git add .
git commit -m "Deploy teste"
git push origin main
```

Acompanhe em: `https://github.com/seu-usuario/seu-repo/actions`

---

## 🌐 Deploy Remoto via Webhook

### Configuração no Servidor

1. **Iniciar servidor webhook (uma vez):**

```powershell
cd C:\Apps\scan-system

# Altere o secret antes de executar!
.\deploy\webhook-server.ps1 -Secret "sua_senha_secreta_aqui"
```

2. **Criar tarefa agendada para iniciar automaticamente:**

```powershell
# Execute como Administrador
$action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-File C:\Apps\scan-system\deploy\webhook-server.ps1 -Secret 'sua_senha_secreta_aqui'"
$trigger = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName "ScanSystem-WebhookServer" -Action $action -Trigger $trigger -Principal $principal
```

3. **Configurar firewall para a porta 9000:**

```powershell
New-NetFirewallRule -DisplayName "Scan System - Webhook" -Direction Inbound -LocalPort 9000 -Protocol TCP -Action Allow
```

### Fazer Deploy do Seu Computador

```powershell
# Do seu computador local
cd caminho\para\scan-system

.\deploy\trigger-deploy.ps1 -ServerIP "192.168.1.100" -Secret "sua_senha_secreta_aqui"
```

---

## 💻 Deploy via PowerShell Remoto

### Habilitar PowerShell Remoting no Servidor

```powershell
# No servidor, execute como Administrador
Enable-PSRemoting -Force
Set-Item WSMan:\localhost\Client\TrustedHosts -Value "*" -Force
```

### Fazer Deploy do Seu Computador

```powershell
# Do seu computador local
cd caminho\para\scan-system

# Será solicitada a senha
.\deploy\remote-deploy.ps1 -ServerIP "192.168.1.100" -Username "Administrator"
```

---

## 💾 Backup e Restauração

### Backup Automático

**Configurar backup agendado no servidor:**

```powershell
# Execute como Administrador no servidor
$action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-File C:\Apps\scan-system\deploy\backup.ps1"
$trigger = New-ScheduledTaskTrigger -Daily -At 2:00AM
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName "ScanSystem-Backup" -Action $action -Trigger $trigger -Principal $principal
```

### Backup Manual

```powershell
# No servidor
cd C:\Apps\scan-system
.\deploy\backup.ps1
```

Backups são salvos em: `C:\Backups\scan-system\`

### Restaurar Backup

```powershell
# No servidor
cd C:\Apps\scan-system
.\deploy\restore.ps1 -BackupFile "C:\Backups\scan-system\backup_20260206_120000.zip"
```

---

## 📊 Monitoramento

### Health Check Automático

O sistema executa verificações a cada 5 minutos:
- ✅ Verifica se Docker está rodando
- ✅ Verifica se containers estão ativos
- ✅ Testa se aplicação responde
- ✅ Verifica espaço em disco
- ✅ Reinicia automaticamente se necessário

**Logs em:** `C:\Apps\scan-system\logs\health-check.log`

### Verificar Status Manualmente

```powershell
# Status dos containers
docker-compose ps

# Logs da aplicação
docker-compose logs -f app

# Logs do banco
docker-compose logs -f postgres

# Uso de recursos
docker stats
```

### Monitoramento via Web

Acesse: `http://seu-servidor:3000`

---

## 🔍 Troubleshooting

### Aplicação não inicia

```powershell
# Verificar logs
docker-compose logs app

# Reiniciar containers
docker-compose restart

# Rebuild completo
docker-compose down
docker-compose up -d --build
```

### Banco de dados com problema

```powershell
# Acessar container do PostgreSQL
docker exec -it scan_postgres psql -U scan_user scan_documents

# Verificar tabelas
\dt

# Sair
\q
```

### Limpar espaço em disco

```powershell
# Limpar containers parados, imagens não usadas, volumes
docker system prune -af --volumes

# Verificar espaço usado pelo Docker
docker system df
```

### Erro de permissão em uploads

```powershell
# Verificar e corrigir permissões
cd C:\Apps\scan-system
icacls uploads /grant "Everyone:(OI)(CI)F" /T
```

### Webhook não funciona

```powershell
# Verificar se o servidor webhook está rodando
Get-Process PowerShell | Where-Object {$_.MainWindowTitle -like "*webhook*"}

# Verificar firewall
Get-NetFirewallRule -DisplayName "Scan System - Webhook"

# Testar porta
Test-NetConnection -ComputerName localhost -Port 9000
```

### Reset completo (cuidado!)

```powershell
# Parar e remover tudo
docker-compose down -v

# Remover volumes do banco (PERDE DADOS!)
docker volume rm scan-system_postgres_data

# Rebuild do zero
docker-compose up -d --build
```

---

## 🎯 Opções de Manutenção Remota

| Método | Vantagens | Desvantagens |
|--------|-----------|--------------|
| **GitHub Actions** | ✅ Totalmente automático<br>✅ Histórico de deploys<br>✅ Integrado ao Git | ❌ Requer configuração inicial<br>❌ Depende do GitHub |
| **Webhook** | ✅ Deploy sob demanda<br>✅ Rápido<br>✅ Um comando | ❌ Requer servidor rodando<br>❌ Menos seguro |
| **PowerShell Remoto** | ✅ Controle total<br>✅ Pode executar qualquer comando<br>✅ Nativo do Windows | ❌ Requer credenciais<br>❌ Mais complexo |
| **RDP** | ✅ Interface gráfica<br>✅ Troubleshooting fácil | ❌ Acesso manual<br>❌ Menos automatizado |

---

## 📞 Comandos Rápidos

```powershell
# Ver status
docker-compose ps

# Ver logs
docker-compose logs -f

# Reiniciar
docker-compose restart

# Atualizar
git pull && docker-compose up -d --build

# Backup
.\deploy\backup.ps1

# Health check manual
.\deploy\health-check.ps1
```

---

## 🔐 Segurança

- ✅ Sempre use senhas fortes nos webhooks
- ✅ Configure firewall adequadamente
- ✅ Use HTTPS em produção
- ✅ Faça backups regulares
- ✅ Mantenha o Windows e Docker atualizados
- ✅ Use VPN para acesso remoto quando possível

---

## 📚 Recursos Adicionais

- [Documentação Docker](https://docs.docker.com/)
- [PowerShell Remoting](https://docs.microsoft.com/pt-br/powershell/scripting/learn/remoting/running-remote-commands)
- [GitHub Actions](https://docs.github.com/pt/actions)

---

**🎉 Pronto! Agora você pode fazer manutenção do servidor sem precisar acessá-lo diretamente!**
