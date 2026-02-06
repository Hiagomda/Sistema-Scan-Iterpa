# Script de instalação inicial no Windows Server
# Execute este script UMA VEZ no servidor Windows

Write-Host "=== Instalação do Sistema de Scan - Windows Server ===" -ForegroundColor Green

# 1. Verificar se está rodando como Administrador
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "ERRO: Execute este script como Administrador!" -ForegroundColor Red
    exit 1
}

# 2. Instalar Chocolatey (gerenciador de pacotes)
Write-Host "`n[1/7] Instalando Chocolatey..." -ForegroundColor Cyan
if (-not (Get-Command choco -ErrorAction SilentlyContinue)) {
    Set-ExecutionPolicy Bypass -Scope Process -Force
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
    iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
    refreshenv
} else {
    Write-Host "Chocolatey já instalado" -ForegroundColor Yellow
}

# 3. Instalar Docker Desktop
Write-Host "`n[2/7] Instalando Docker Desktop..." -ForegroundColor Cyan
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    choco install docker-desktop -y
    Write-Host "Docker instalado. REINICIE O SERVIDOR e execute este script novamente." -ForegroundColor Yellow
    exit 0
} else {
    Write-Host "Docker já instalado" -ForegroundColor Yellow
}

# 4. Instalar Git
Write-Host "`n[3/7] Instalando Git..." -ForegroundColor Cyan
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    choco install git -y
    refreshenv
} else {
    Write-Host "Git já instalado" -ForegroundColor Yellow
}

# 5. Criar diretório da aplicação
Write-Host "`n[4/7] Criando diretório da aplicação..." -ForegroundColor Cyan
$appDir = "C:\Apps\scan-system"
if (-not (Test-Path $appDir)) {
    New-Item -ItemType Directory -Path $appDir -Force | Out-Null
    Write-Host "Diretório criado: $appDir" -ForegroundColor Green
}

# 6. Configurar firewall
Write-Host "`n[5/7] Configurando Firewall..." -ForegroundColor Cyan
$rules = @(
    @{Name="Scan System - HTTP"; Port=3000; Protocol="TCP"},
    @{Name="Scan System - PostgreSQL"; Port=5432; Protocol="TCP"}
)

foreach ($rule in $rules) {
    $existingRule = Get-NetFirewallRule -DisplayName $rule.Name -ErrorAction SilentlyContinue
    if (-not $existingRule) {
        New-NetFirewallRule -DisplayName $rule.Name -Direction Inbound -LocalPort $rule.Port -Protocol $rule.Protocol -Action Allow | Out-Null
        Write-Host "Regra criada: $($rule.Name)" -ForegroundColor Green
    } else {
        Write-Host "Regra já existe: $($rule.Name)" -ForegroundColor Yellow
    }
}

# 7. Criar tarefa agendada para verificar saúde do serviço
Write-Host "`n[6/7] Criando tarefa de monitoramento..." -ForegroundColor Cyan
$taskName = "ScanSystem-HealthCheck"
$taskExists = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue

if (-not $taskExists) {
    $action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-File C:\Apps\scan-system\deploy\health-check.ps1"
    $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 5)
    $principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
    Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $principal -Description "Verifica saúde do Scan System a cada 5 minutos"
    Write-Host "Tarefa agendada criada" -ForegroundColor Green
} else {
    Write-Host "Tarefa agendada já existe" -ForegroundColor Yellow
}

# 8. Instalar OpenSSH Server (para acesso remoto)
Write-Host "`n[7/7] Instalando OpenSSH Server..." -ForegroundColor Cyan
$sshInstalled = Get-WindowsCapability -Online | Where-Object Name -like 'OpenSSH.Server*' | Where-Object State -eq "Installed"

if (-not $sshInstalled) {
    Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0
    Start-Service sshd
    Set-Service -Name sshd -StartupType 'Automatic'
    Write-Host "OpenSSH Server instalado e iniciado" -ForegroundColor Green
} else {
    Write-Host "OpenSSH Server já instalado" -ForegroundColor Yellow
}

Write-Host "`n=== Instalação Concluída! ===" -ForegroundColor Green
Write-Host "`nPróximos passos:" -ForegroundColor Yellow
Write-Host "1. Clone o repositório em: $appDir"
Write-Host "2. Execute: cd $appDir"
Write-Host "3. Execute: docker-compose up -d"
Write-Host "4. Acesse: http://localhost:3000"
Write-Host "`nPara manutenção remota, use os scripts em $appDir\deploy\" -ForegroundColor Cyan
