# Deploy remoto via PowerShell

param(
    [Parameter(Mandatory=$true)]
    [string]$ServerIP,
    
    [Parameter(Mandatory=$false)]
    [string]$Username = "Administrator"
)

Write-Host "Deploy remoto para $ServerIP" -ForegroundColor Green

$Credential = Get-Credential -UserName $Username -Message "Credenciais do servidor $ServerIP"

try {
    if (-not (Test-Connection -ComputerName $ServerIP -Count 2 -Quiet)) {
        throw "Não conseguiu conectar ao servidor"
    }

    Write-Host "`nAtualizando..." -ForegroundColor Cyan
    
    $scriptBlock = {
        param($appDir)
        
        cd $appDir
        git pull origin main
        docker-compose down
        docker-compose up -d --build
        docker system prune -f
    }
    
    Invoke-Command -ComputerName $ServerIP -Credential $Credential -ScriptBlock $scriptBlock -ArgumentList "C:\Apps\scan-system"
    
    Write-Host "`nDeploy completo!" -ForegroundColor Green
    Write-Host "App: http://${ServerIP}:3000" -ForegroundColor Cyan
    
} catch {
    Write-Host "`nErro: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
