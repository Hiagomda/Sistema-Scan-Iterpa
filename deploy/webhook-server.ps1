# Servidor webhook para receber notificações de deploy
# Execute este script NO SERVIDOR para habilitar deploys via webhook

param(
    [int]$Port = 9000,
    [string]$Secret = "change_this_secret_key_123"
)

Write-Host "=== Iniciando Webhook Server ===" -ForegroundColor Green
Write-Host "Porta: $Port" -ForegroundColor Cyan
Write-Host "Para parar o servidor, pressione Ctrl+C" -ForegroundColor Yellow

# Criar listener HTTP
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://+:$Port/deploy/")
$listener.Start()

Write-Host "`nWebhook Server ativo em http://localhost:$Port/deploy/" -ForegroundColor Green
Write-Host "Aguardando requisições..." -ForegroundColor Cyan

try {
    while ($listener.IsListening) {
        # Aguardar requisição
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        
        $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
        Write-Host "`n[$timestamp] Requisição recebida de $($request.RemoteEndPoint)" -ForegroundColor Yellow
        
        # Processar apenas POST
        if ($request.HttpMethod -eq "POST") {
            # Ler body da requisição
            $reader = New-Object System.IO.StreamReader($request.InputStream)
            $body = $reader.ReadToEnd()
            $reader.Close()
            
            # Parse JSON
            try {
                $data = $body | ConvertFrom-Json
                
                # Verificar secret
                if ($data.secret -eq $Secret) {
                    Write-Host "Secret válido. Iniciando deploy..." -ForegroundColor Green
                    
                    # Executar deploy em background
                    Start-Job -ScriptBlock {
                        cd C:\Apps\scan-system
                        git pull origin main
                        docker-compose down
                        docker-compose up -d --build
                        docker system prune -f
                    } | Out-Null
                    
                    # Resposta de sucesso
                    $responseText = @{
                        status = "success"
                        message = "Deploy iniciado com sucesso"
                        timestamp = $timestamp
                    } | ConvertTo-Json
                    
                    $buffer = [System.Text.Encoding]::UTF8.GetBytes($responseText)
                    $response.StatusCode = 200
                    $response.ContentType = "application/json"
                    $response.ContentLength64 = $buffer.Length
                    $response.OutputStream.Write($buffer, 0, $buffer.Length)
                    
                    Write-Host "Deploy iniciado!" -ForegroundColor Green
                    
                } else {
                    Write-Host "Secret inválido!" -ForegroundColor Red
                    $response.StatusCode = 403
                }
                
            } catch {
                Write-Host "Erro ao processar requisição: $($_.Exception.Message)" -ForegroundColor Red
                $response.StatusCode = 400
            }
            
        } else {
            Write-Host "Método não permitido: $($request.HttpMethod)" -ForegroundColor Red
            $response.StatusCode = 405
        }
        
        $response.Close()
    }
} finally {
    $listener.Stop()
    Write-Host "`nWebhook Server finalizado" -ForegroundColor Yellow
}
