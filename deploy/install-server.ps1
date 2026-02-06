# Setup inicial do servidor

Write-Host "Setup Scan System" -ForegroundColor Green

# Verificar permissões
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "Execute como Administrador" -ForegroundColor Red
    exit 1
}

Write-Host "`nInstalando dependências..." -ForegroundColor Cyan

# Chocolatey
if (-not (Get-Command choco -ErrorAction SilentlyContinue)) {
    Set-ExecutionPolicy Bypass -Scope Process -Force
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
    iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
    refreshenv
}

# Docker
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    choco install docker-desktop -y
    Write-Host "Docker instalado. Reinicie o servidor." -ForegroundColor Yellow
    exit 0
}

# Git
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    choco install git -y
    refreshenv
}

# Diretório da aplicação
Write-Host "`nPrependendo diretórios..." -ForegroundColor Cyan
$appDir = "C:\Apps\scan-system"
if (-not (Test-Path $appDir)) {
    New-Item -ItemType Directory -Path $appDir -Force | Out-Null
}

# Firewall
Write-Host "`nConfigurando firewall..." -ForegroundColor Cyan
$rules = @(
    @{Name="Scan - HTTP"; Port=3000; Protocol="TCP"},
    @{Name="Scan - PostgreSQL"; Port=5432; Protocol="TCP"}
)

foreach ($rule in $rules) {
    $existingRule = Get-NetFirewallRule -DisplayName $rule.Name -ErrorAction SilentlyContinue
    if (-not $existingRule) {
        New-NetFirewallRule -DisplayName $rule.Name -Direction Inbound -LocalPort $rule.Port -Protocol $rule.Protocol -Action Allow | Out-Null
    }
}

# Health check automático
Write-Host "`nConfigurando health check..." -ForegroundColor Cyan
$taskName = "ScanSystem-HealthCheck"
$taskExists = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue

if (-not $taskExists) {
    $action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-File C:\Apps\scan-system\deploy\health-check.ps1"
    $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 5)
    $principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
    Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $principal
}

# OpenSSH para acesso remoto
Write-Host "`nInstalando OpenSSH..." -ForegroundColor Cyan
$sshInstalled = Get-WindowsCapability -Online | Where-Object Name -like 'OpenSSH.Server*' | Where-Object State -eq "Installed"

if (-not $sshInstalled) {
    Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0
    Start-Service sshd
    Set-Service -Name sshd -StartupType 'Automatic'
}

Write-Host "`nSetup completo!" -ForegroundColor Green
