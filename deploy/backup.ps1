# Script de backup automático
# Execute no servidor ou agende via Task Scheduler

param(
    [string]$BackupDir = "C:\Backups\scan-system",
    [int]$RetentionDays = 7
)

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupName = "backup_$timestamp"
$backupPath = Join-Path $BackupDir $backupName

Write-Host "=== Backup do Scan System ===" -ForegroundColor Green
Write-Host "Destino: $backupPath" -ForegroundColor Cyan

# Criar diretório de backup
if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

New-Item -ItemType Directory -Path $backupPath -Force | Out-Null

try {
    # 1. Backup do banco de dados PostgreSQL
    Write-Host "`n[1/3] Backup do banco de dados..." -ForegroundColor Cyan
    $dbBackupFile = Join-Path $backupPath "database.sql"
    docker exec scan_postgres pg_dump -U scan_user scan_documents > $dbBackupFile
    Write-Host "Banco de dados: OK" -ForegroundColor Green
    
    # 2. Backup dos arquivos uploads
    Write-Host "`n[2/3] Backup dos uploads..." -ForegroundColor Cyan
    $uploadsSource = "C:\Apps\scan-system\uploads"
    $uploadsBackup = Join-Path $backupPath "uploads"
    if (Test-Path $uploadsSource) {
        Copy-Item -Path $uploadsSource -Destination $uploadsBackup -Recurse -Force
        Write-Host "Uploads: OK" -ForegroundColor Green
    } else {
        Write-Host "Diretório uploads não encontrado" -ForegroundColor Yellow
    }
    
    # 3. Backup das configurações
    Write-Host "`n[3/3] Backup das configurações..." -ForegroundColor Cyan
    $configFiles = @(
        "C:\Apps\scan-system\.env",
        "C:\Apps\scan-system\docker-compose.yml"
    )
    
    foreach ($file in $configFiles) {
        if (Test-Path $file) {
            Copy-Item -Path $file -Destination $backupPath -Force
        }
    }
    Write-Host "Configurações: OK" -ForegroundColor Green
    
    # Compactar backup
    Write-Host "`nCompactando backup..." -ForegroundColor Cyan
    $zipFile = "$backupPath.zip"
    Compress-Archive -Path $backupPath -DestinationPath $zipFile -Force
    Remove-Item -Path $backupPath -Recurse -Force
    
    $zipSize = [math]::Round((Get-Item $zipFile).Length / 1MB, 2)
    Write-Host "Backup criado: $zipFile ($zipSize MB)" -ForegroundColor Green
    
    # Limpar backups antigos
    Write-Host "`nLimpando backups antigos (> $RetentionDays dias)..." -ForegroundColor Cyan
    $oldBackups = Get-ChildItem $BackupDir -Filter "backup_*.zip" | 
                  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) }
    
    foreach ($old in $oldBackups) {
        Remove-Item $old.FullName -Force
        Write-Host "Removido: $($old.Name)" -ForegroundColor Yellow
    }
    
    Write-Host "`n=== Backup Concluído com Sucesso! ===" -ForegroundColor Green
    
} catch {
    Write-Host "`nERRO durante backup: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
