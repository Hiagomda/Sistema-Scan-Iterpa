# Servidor webhook para deploy

param(
    [int]$Port = 9000,
    [string]$Secret = "change_this_secret_key_123"
)

Write-Host "Webhook server na porta $Port" -ForegroundColor Green

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://+:$Port/deploy/")
$listener.Start()

Write-Host "Aguardando requisições..." -ForegroundColor Cyan

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        
        if ($request.HttpMethod -eq "POST") {
            $reader = New-Object System.IO.StreamReader($request.InputStream)
            $body = $reader.ReadToEnd()
            $reader.Close()
            
            try {
                $data = $body | ConvertFrom-Json
                
                if ($data.secret -eq $Secret) {
                    Write-Host "Deploy disparado..." -ForegroundColor Green
                    
                    Start-Job -ScriptBlock {
                        cd C:\Apps\scan-system
                        git pull origin main
                        docker-compose down
                        docker-compose up -d --build
                        docker system prune -f
                    } | Out-Null
                    
                    $responseText = @{
                        status = "ok"
                        message = "Deploy iniciado"
                    } | ConvertTo-Json
                    
                    $buffer = [System.Text.Encoding]::UTF8.GetBytes($responseText)
                    $response.StatusCode = 200
                    $response.ContentType = "application/json"
                    $response.ContentLength64 = $buffer.Length
                    $response.OutputStream.Write($buffer, 0, $buffer.Length)
                    
                } else {
                    $response.StatusCode = 403
                }
                
            } catch {
                $response.StatusCode = 400
            }
            
        } else {
            $response.StatusCode = 405
        }
        
        $response.Close()
    }
} finally {
    $listener.Stop()
}
