# Script de verificação de saúde do sistema
# Executado automaticamente a cada 5 minutos

$logFile = "C:\Apps\scan-system\logs\health-check.log"
$maxLogSize = 10MB

# Criar diretório de logs se não existir
$logDir = Split-Path $logFile -Parent
if (-not (Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}

# Rotacionar log se muito grande
if ((Test-Path $logFile) -and ((Get-Item $logFile).Length -gt $maxLogSize)) {
    Move-Item $logFile "$logFile.old" -Force
}

function Write-Log {
    param($Message, $Level = "INFO")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    "$timestamp [$Level] $Message" | Out-File $logFile -Append
}

Write-Log "=== Health Check Iniciado ==="

try {
    # Verificar se Docker está rodando
    $dockerRunning = Get-Process "Docker Desktop" -ErrorAction SilentlyContinue
    if (-not $dockerRunning) {
        Write-Log "Docker Desktop não está rodando!" "ERROR"
        Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
        Start-Sleep -Seconds 30
    }

    # Verificar containers
    cd C:\Apps\scan-system
    $containers = docker ps --format "{{.Names}}" 2>$null
    
    if ($containers -notcontains "scan_app") {
        Write-Log "Container scan_app não encontrado. Reiniciando..." "WARN"
        docker-compose up -d
        Write-Log "Containers reiniciados" "INFO"
    } else {
        # Verificar se a aplicação responde
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 10 -UseBasicParsing
            if ($response.StatusCode -eq 200) {
                Write-Log "Aplicação respondendo corretamente" "INFO"
            }
        } catch {
            Write-Log "Aplicação não responde. Reiniciando containers..." "WARN"
            docker-compose restart
            Write-Log "Containers reiniciados" "INFO"
        }
    }

    # Verificar espaço em disco
    $disk = Get-PSDrive C
    $freeSpaceGB = [math]::Round($disk.Free / 1GB, 2)
    if ($freeSpaceGB -lt 5) {
        Write-Log "ALERTA: Pouco espaço em disco! Apenas ${freeSpaceGB}GB livres" "WARN"
        # Limpar imagens Docker antigas
        docker system prune -af --volumes
        Write-Log "Limpeza Docker executada" "INFO"
    }

} catch {
    Write-Log "Erro durante health check: $($_.Exception.Message)" "ERROR"
}

Write-Log "=== Health Check Finalizado ==="
