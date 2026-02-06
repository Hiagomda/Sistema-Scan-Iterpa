# Disparar deploy via webhook

param(
    [Parameter(Mandatory=$true)]
    [string]$ServerIP,
    
    [Parameter(Mandatory=$false)]
    [int]$Port = 9000,
    
    [Parameter(Mandatory=$false)]
    [string]$Secret = "change_this_secret_key_123"
)

Write-Host "Disparando deploy para $ServerIP" -ForegroundColor Green

try {
    $body = @{
        secret = $Secret
        timestamp = (Get-Date).ToString("o")
    } | ConvertTo-Json
    
    $response = Invoke-RestMethod -Uri "http://${ServerIP}:${Port}/deploy/" -Method POST -Body $body -ContentType "application/json" -TimeoutSec 30
    
    Write-Host $response.message -ForegroundColor Green
    Write-Host "Deploy disparado!" -ForegroundColor Green
    
} catch {
    Write-Host "`nErro: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
