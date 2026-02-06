# Script para fazer deploy remoto DO SEU COMPUTADOR para o servidor
# Execute este script no seu computador local, não no servidor

param(
    [Parameter(Mandatory=$true)]
    [string]$ServerIP,
    
    [Parameter(Mandatory=$false)]
    [string]$Username = "Administrator",
    
    [Parameter(Mandatory=$false)]
    [PSCredential]$Credential
)

Write-Host "=== Deploy Remoto para Windows Server ===" -ForegroundColor Green
Write-Host "Servidor: $ServerIP" -ForegroundColor Cyan

# Solicitar credenciais se não fornecidas
if (-not $Credential) {
    $Credential = Get-Credential -UserName $Username -Message "Digite as credenciais do servidor $ServerIP"
}

try {
    # Testar conexão
    Write-Host "`nTestando conexão com servidor..." -ForegroundColor Cyan
    if (-not (Test-Connection -ComputerName $ServerIP -Count 2 -Quiet)) {
        throw "Não foi possível conectar ao servidor $ServerIP"
    }
    Write-Host "Conexão OK" -ForegroundColor Green

    # Executar deploy remoto
    Write-Host "`nExecutando deploy..." -ForegroundColor Cyan
    
    $scriptBlock = {
        param($appDir)
        
        cd $appDir
        Write-Host "Atualizando código do repositório..."
        git pull origin main
        
        Write-Host "Parando containers..."
        docker-compose down
        
        Write-Host "Construindo e iniciando containers..."
        docker-compose up -d --build
        
        Write-Host "Aguardando containers iniciarem..."
        Start-Sleep -Seconds 10
        
        Write-Host "Status dos containers:"
        docker-compose ps
        
        Write-Host "Limpando imagens antigas..."
        docker system prune -f
        
        Write-Host "`nDeploy concluído!"
    }
    
    Invoke-Command -ComputerName $ServerIP -Credential $Credential -ScriptBlock $scriptBlock -ArgumentList "C:\Apps\scan-system"
    
    Write-Host "`n=== Deploy Concluído com Sucesso! ===" -ForegroundColor Green
    Write-Host "Aplicação disponível em: http://${ServerIP}:3000" -ForegroundColor Cyan
    
} catch {
    Write-Host "`nERRO: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
