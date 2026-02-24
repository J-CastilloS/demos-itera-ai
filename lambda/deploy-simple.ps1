$FunctionName = "video-detection-rekognition"
$Region = "us-east-1"

$env:AWS_ACCESS_KEY_ID = "AKIA6AZBQZVGKSQEP6PG"
$env:AWS_SECRET_ACCESS_KEY = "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"
$env:AWS_DEFAULT_REGION = $Region

Write-Host "Actualizando Lambda..." -ForegroundColor Yellow

# Solo actualizar código si ya existe
$funcCheck = aws lambda get-function --function-name $FunctionName 2>&1

if ($LASTEXITCODE -eq 0) {
    # Crear ZIP
    if (Test-Path function.zip) { Remove-Item function.zip }
    Compress-Archive -Path index.js,node_modules,package.json -DestinationPath function.zip -Force
    
    # Actualizar código
    aws lambda update-function-code --function-name $FunctionName --zip-file fileb://function.zip --no-cli-pager | Out-Null
    
    Write-Host "Lambda actualizado" -ForegroundColor Green
} else {
    Write-Host "Error: Lambda no existe. Usa deploy-windows.ps1 para crear" -ForegroundColor Red
}
