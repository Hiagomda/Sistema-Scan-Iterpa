# Script para disparar deploy remoto via webhook
# Execute do seu computador local para fazer deploy no servidor

param(
    [Parameter(Mandatory=$true)]
    [string]$ServerIP,
    
    [Parameter(Mandatory=$false)]
    [int]$Port = 9000,
    
    [Parameter(Mandatory=$false)]
    [string]$Secret = "change_this_secret_key_123"
)

Write-Host "=== Disparando Deploy Remoto ===" -ForegroundColor Green
Write-Host "Servidor: http://${ServerIP}:${Port}" -ForegroundColor Cyan

try {
    $body = @{
        secret = $Secret
        timestamp = (Get-Date).ToString("o")
    } | ConvertTo-Json
    
    $response = Invoke-RestMethod -Uri "http://${ServerIP}:${Port}/deploy/" -Method POST -Body $body -ContentType "application/json" -TimeoutSec 30
    
    Write-Host "`nResposta do servidor:" -ForegroundColor Yellow
    Write-Host $response.message -ForegroundColor Green
    Write-Host "`nDeploy disparado com sucesso!" -ForegroundColor Green
    Write-Host "Aguarde alguns minutos para a aplicação reiniciar." -ForegroundColor Cyan
    
} catch {
    Write-Host "`nERRO ao disparar deploy:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
