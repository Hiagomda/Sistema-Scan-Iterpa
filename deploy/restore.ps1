# Script de restauração de backup

param(
    [Parameter(Mandatory=$true)]
    [string]$BackupFile
)

Write-Host "=== Restauração do Scan System ===" -ForegroundColor Green
Write-Host "Backup: $BackupFile" -ForegroundColor Cyan

if (-not (Test-Path $BackupFile)) {
    Write-Host "ERRO: Arquivo de backup não encontrado!" -ForegroundColor Red
    exit 1
}

# Confirmar restauração
$confirm = Read-Host "`nAtenção: Esta operação irá sobrescrever dados atuais. Continuar? (s/n)"
if ($confirm -ne 's') {
    Write-Host "Operação cancelada" -ForegroundColor Yellow
    exit 0
}

try {
    # Descompactar backup
    $tempDir = Join-Path $env:TEMP "scan_restore_$(Get-Date -Format 'yyyyMMddHHmmss')"
    Write-Host "`nDescompactando backup..." -ForegroundColor Cyan
    Expand-Archive -Path $BackupFile -DestinationPath $tempDir -Force
    
    # Encontrar diretório do backup
    $backupDir = Get-ChildItem $tempDir -Directory | Select-Object -First 1
    if (-not $backupDir) {
        $backupDir = $tempDir
    }
    
    # Parar containers
    Write-Host "`nParando containers..." -ForegroundColor Cyan
    cd C:\Apps\scan-system
    docker-compose down
    
    # Restaurar banco de dados
    Write-Host "`nRestaurando banco de dados..." -ForegroundColor Cyan
    $dbFile = Join-Path $backupDir.FullName "database.sql"
    if (Test-Path $dbFile) {
        docker-compose up -d postgres
        Start-Sleep -Seconds 10
        Get-Content $dbFile | docker exec -i scan_postgres psql -U scan_user scan_documents
        Write-Host "Banco de dados restaurado" -ForegroundColor Green
    }
    
    # Restaurar uploads
    Write-Host "`nRestaurando arquivos..." -ForegroundColor Cyan
    $uploadsBackup = Join-Path $backupDir.FullName "uploads"
    if (Test-Path $uploadsBackup) {
        $uploadsDir = "C:\Apps\scan-system\uploads"
        if (Test-Path $uploadsDir) {
            Remove-Item $uploadsDir -Recurse -Force
        }
        Copy-Item -Path $uploadsBackup -Destination $uploadsDir -Recurse -Force
        Write-Host "Arquivos restaurados" -ForegroundColor Green
    }
    
    # Restaurar configurações
    Write-Host "`nRestaurando configurações..." -ForegroundColor Cyan
    $envFile = Join-Path $backupDir.FullName ".env"
    if (Test-Path $envFile) {
        Copy-Item -Path $envFile -Destination "C:\Apps\scan-system\.env" -Force
    }
    
    # Reiniciar aplicação
    Write-Host "`nReiniciando aplicação..." -ForegroundColor Cyan
    docker-compose up -d
    
    # Limpar temporários
    Remove-Item $tempDir -Recurse -Force
    
    Write-Host "`n=== Restauração Concluída com Sucesso! ===" -ForegroundColor Green
    Write-Host "Aplicação disponível em: http://localhost:3000" -ForegroundColor Cyan
    
} catch {
    Write-Host "`nERRO durante restauração: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
