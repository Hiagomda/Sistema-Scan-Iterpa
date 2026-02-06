# Backup do sistema

param(
    [string]$BackupDir = "C:\Backups\scan-system",
    [int]$RetentionDays = 7
)

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupName = "backup_$timestamp"
$backupPath = Join-Path $BackupDir $backupName

Write-Host "Fazendo backup..." -ForegroundColor Green

if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

New-Item -ItemType Directory -Path $backupPath -Force | Out-Null

try {
    # Banco de dados
    $dbBackupFile = Join-Path $backupPath "database.sql"
    docker exec scan_postgres pg_dump -U scan_user scan_documents > $dbBackupFile
    
    # Uploads
    $uploadsSource = "C:\Apps\scan-system\uploads"
    $uploadsBackup = Join-Path $backupPath "uploads"
    if (Test-Path $uploadsSource) {
        Copy-Item -Path $uploadsSource -Destination $uploadsBackup -Recurse -Force
    }
    
    # Configs
    $configFiles = @(
        "C:\Apps\scan-system\.env",
        "C:\Apps\scan-system\docker-compose.yml"
    )
    
    foreach ($file in $configFiles) {
        if (Test-Path $file) {
            Copy-Item -Path $file -Destination $backupPath -Force
        }
    }
    
    # Compactar
    Write-Host "`nCompactando..." -ForegroundColor Cyan
    $zipFile = "$backupPath.zip"
    Compress-Archive -Path $backupPath -DestinationPath $zipFile -Force
    Remove-Item -Path $backupPath -Recurse -Force
    
    $zipSize = [math]::Round((Get-Item $zipFile).Length / 1MB, 2)
    Write-Host "Backup: $zipFile ($zipSize MB)" -ForegroundColor Green
    
    # Limpar antigos
    Write-Host "`nLimpando backups antigos..." -ForegroundColor Cyan
    $oldBackups = Get-ChildItem $BackupDir -Filter "backup_*.zip" | 
                  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) }
    
    foreach ($old in $oldBackups) {
        Remove-Item $old.FullName -Force
    }
    
    Write-Host "`nBackup completo!" -ForegroundColor Green
    
} catch {
    Write-Host "`nErro: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
