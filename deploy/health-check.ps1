# Health check automático

$logFile = "C:\Apps\scan-system\logs\health-check.log"
$logDir = Split-Path $logFile -Parent

if (-not (Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}

if ((Test-Path $logFile) -and ((Get-Item $logFile).Length -gt 10MB)) {
    Move-Item $logFile "$logFile.old" -Force
}

function Write-Log {
    param($Message, $Level = "INFO")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    "$timestamp [$Level] $Message" | Out-File $logFile -Append
}

try {
    $dockerRunning = Get-Process "Docker Desktop" -ErrorAction SilentlyContinue
    if (-not $dockerRunning) {
        Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
        Start-Sleep -Seconds 30
    }

    cd C:\Apps\scan-system
    $containers = docker ps --format "{{.Names}}" 2>$null
    
    if ($containers -notcontains "scan_app") {
        Write-Log "Reiniciando containers"
        docker-compose up -d
    } else {
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 10 -UseBasicParsing
        } catch {
            Write-Log "App não respondeu, reiniciando"
            docker-compose restart
        }
    }

    $disk = Get-PSDrive C
    $freeSpaceGB = [math]::Round($disk.Free / 1GB, 2)
    if ($freeSpaceGB -lt 5) {
        docker system prune -af --volumes
    }

} catch {
    Write-Log "Erro: $($_.Exception.Message)" "ERROR"
}
