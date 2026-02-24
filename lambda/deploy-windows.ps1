# PowerShell script para desplegar Lambda en Windows

Write-Host "🚀 Desplegando Lambda Function..." -ForegroundColor Green

# Instalar dependencias
Write-Host "📦 Instalando dependencias..." -ForegroundColor Yellow
npm install

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Error instalando dependencias" -ForegroundColor Red
    exit 1
}

# Crear ZIP
Write-Host "📦 Creando archivo ZIP..." -ForegroundColor Yellow
if (Test-Path function.zip) {
    Remove-Item function.zip
}

Compress-Archive -Path index.js,node_modules,package.json -DestinationPath function.zip -Force

Write-Host "✅ Archivo function.zip creado" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Próximos pasos:" -ForegroundColor Cyan
Write-Host "1. Ve a AWS Lambda Console" -ForegroundColor White
Write-Host "2. Crea o actualiza la función 'video-detection'" -ForegroundColor White
Write-Host "3. Sube el archivo function.zip" -ForegroundColor White
Write-Host "4. Configura Function URL con CORS habilitado" -ForegroundColor White
Write-Host "5. Copia la URL y actualiza NEXT_PUBLIC_LAMBDA_URL en .env" -ForegroundColor White
