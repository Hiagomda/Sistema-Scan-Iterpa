# Restaurar backup

param(
    [Parameter(Mandatory=$true)]
    [string]$BackupFile
)

Write-Host "Restaurando backup..." -ForegroundColor Green

if (-not (Test-Path $BackupFile)) {
    Write-Host "Arquivo não encontrado" -ForegroundColor Red
    exit 1
}

$confirm = Read-Host "`nContinuar? (s/n)"
if ($confirm -ne 's') {
    Write-Host "Cancelado"
    exit 0
}

try {
    $tempDir = Join-Path $env:TEMP "scan_restore_$(Get-Date -Format 'yyyyMMddHHmmss')"
    Write-Host "`nDescompactando..." -ForegroundColor Cyan
    Expand-Archive -Path $BackupFile -DestinationPath $tempDir -Force
    
    $backupDir = Get-ChildItem $tempDir -Directory | Select-Object -First 1
    if (-not $backupDir) {
        $backupDir = $tempDir
    }
    
    Write-Host "`nParando containers..." -ForegroundColor Cyan
    cd C:\Apps\scan-system
    docker-compose down
    
    # Restaurar banco
    Write-Host "`nRestaurando banco..." -ForegroundColor Cyan
    $dbFile = Join-Path $backupDir.FullName "database.sql"
    if (Test-Path $dbFile) {
        docker-compose up -d postgres
        Start-Sleep -Seconds 10
        Get-Content $dbFile | docker exec -i scan_postgres psql -U scan_user scan_documents
    }
    
    # Restaurar arquivos
    Write-Host "`nRestaurando arquivos..." -ForegroundColor Cyan
    $uploadsBackup = Join-Path $backupDir.FullName "uploads"
    if (Test-Path $uploadsBackup) {
        $uploadsDir = "C:\Apps\scan-system\uploads"
        if (Test-Path $uploadsDir) {
            Remove-Item $uploadsDir -Recurse -Force
        }
        Copy-Item -Path $uploadsBackup -Destination $uploadsDir -Recurse -Force
    }
    
    Write-Host "`nReiniciando..." -ForegroundColor Cyan
    docker-compose up -d
    
    Remove-Item $tempDir -Recurse -Force
    
    Write-Host "`nRestauração completa!" -ForegroundColor Green
    
} catch {
    Write-Host "`nErro: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
