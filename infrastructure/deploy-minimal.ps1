$ErrorActionPreference = "Stop"

# Cargar credenciales desde .env
Get-Content "../../.env" | ForEach-Object {
    if ($_ -match '^([^=]+)=(.*)$') {
        [Environment]::SetEnvironmentVariable($matches[1], $matches[2])
    }
}

$env:AWS_PAGER=''

$REGION = "us-east-1"
$FUNCTION_NAME = "invoice-processor-function"
$ROLE_NAME = "invoice-processor-lambda-role"

Write-Host "Desplegando infraestructura serverless MINIMAL..." -ForegroundColor Green
Write-Host "Sin DynamoDB, sin S3, solo Lambda + Textract + Bedrock" -ForegroundColor Cyan

# 1. Crear IAM Role
Write-Host ""
Write-Host "Creando rol IAM..." -ForegroundColor Yellow
$ROLE_ARN = aws iam create-role --role-name $ROLE_NAME --assume-role-policy-document file://trust-policy.json --tags "Key=Project,Value=InvoiceProcessor" "Key=Creator,Value=JuanMa" --query 'Role.Arn' --output text 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Rol ya existe, obteniendo ARN..." -ForegroundColor Yellow
    $ROLE_ARN = aws iam get-role --role-name $ROLE_NAME --query 'Role.Arn' --output text
}
Write-Host "Rol ARN: $ROLE_ARN" -ForegroundColor Cyan

# 2. Adjuntar políticas
Write-Host ""
Write-Host "Adjuntando politicas..." -ForegroundColor Yellow
aws iam attach-role-policy --role-name $ROLE_NAME --policy-arn "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole" 2>$null

# Política inline simplificada (sin DynamoDB)
$POLICY = @"
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "textract:AnalyzeDocument",
        "textract:DetectDocumentText"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": "bedrock:InvokeModel",
      "Resource": "arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-haiku-20240307-v1:0"
    }
  ]
}
"@

Set-Content -Path "minimal-policy.json" -Value $POLICY
aws iam put-role-policy --role-name $ROLE_NAME --policy-name "InvoiceProcessorMinimalPolicy" --policy-document file://minimal-policy.json 2>$null
Remove-Item -Force minimal-policy.json

Write-Host "Esperando propagacion de IAM (15 segundos)..." -ForegroundColor Yellow
Start-Sleep -Seconds 15

# 3. Reinstalar dependencias sin DynamoDB/S3
Write-Host ""
Write-Host "Reinstalando dependencias..." -ForegroundColor Yellow
Set-Location lambda
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm install --production --silent
Remove-Item -Force function.zip -ErrorAction SilentlyContinue
Compress-Archive -Path * -DestinationPath function.zip -Force
Set-Location ..

# 4. Crear Lambda Function
Write-Host ""
Write-Host "Creando funcion Lambda..." -ForegroundColor Yellow
$FUNCTION_ARN = aws lambda create-function --function-name $FUNCTION_NAME --runtime nodejs20.x --role $ROLE_ARN --handler index.handler --zip-file fileb://lambda/function.zip --timeout 60 --memory-size 512 --tags "Project=InvoiceProcessor,Creator=JuanMa,Purpose=DemoIteraAIMX" --region $REGION --query 'FunctionArn' --output text 2>$null

if ($LASTEXITCODE -ne 0) {
    Write-Host "Funcion ya existe, actualizando..." -ForegroundColor Yellow
    aws lambda update-function-code --function-name $FUNCTION_NAME --zip-file fileb://lambda/function.zip --region $REGION | Out-Null
    Start-Sleep -Seconds 5
    $FUNCTION_ARN = aws lambda get-function --function-name $FUNCTION_NAME --query 'Configuration.FunctionArn' --output text
}
Write-Host "Funcion ARN: $FUNCTION_ARN" -ForegroundColor Cyan

# 5. Crear Function URL
Write-Host ""
Write-Host "Creando Function URL..." -ForegroundColor Yellow
$LAMBDA_URL = aws lambda create-function-url-config --function-name $FUNCTION_NAME --auth-type NONE --cors "AllowOrigins=*,AllowMethods=GET,POST,DELETE,OPTIONS,AllowHeaders=*,MaxAge=300" --region $REGION --query 'FunctionUrl' --output text 2>$null

if ($LASTEXITCODE -ne 0) {
    Write-Host "URL ya existe, obteniendo..." -ForegroundColor Yellow
    $LAMBDA_URL = aws lambda get-function-url-config --function-name $FUNCTION_NAME --query 'FunctionUrl' --output text
}
Write-Host "Lambda URL: $LAMBDA_URL" -ForegroundColor Cyan

# 6. Permisos
Write-Host ""
Write-Host "Configurando permisos..." -ForegroundColor Yellow
aws lambda add-permission --function-name $FUNCTION_NAME --statement-id FunctionURLAllowPublicAccess --action lambda:InvokeFunctionUrl --principal "*" --function-url-auth-type NONE --region $REGION 2>$null

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "INFRAESTRUCTURA DESPLEGADA!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Lambda URL: $LAMBDA_URL" -ForegroundColor Cyan
Write-Host ""
Write-Host "Recursos creados:" -ForegroundColor Yellow
Write-Host "  - Lambda Function (con almacenamiento en memoria)" -ForegroundColor White
Write-Host "  - IAM Role con permisos Textract + Bedrock" -ForegroundColor White
Write-Host "  - Function URL publica (sin API Gateway)" -ForegroundColor White
Write-Host ""
Write-Host "Tags aplicados:" -ForegroundColor Yellow
Write-Host "  - Project: InvoiceProcessor" -ForegroundColor White
Write-Host "  - Creator: JuanMa" -ForegroundColor White
Write-Host "  - Purpose: DemoIteraAIMX" -ForegroundColor White

# Actualizar .env
Write-Host ""
Write-Host "Actualizando .env del frontend..." -ForegroundColor Yellow
Set-Content -Path "../src/front/.env" -Value "VITE_API_URL=$LAMBDA_URL"

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "PROXIMOS PASOS" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "1. Prueba la API:" -ForegroundColor Yellow
Write-Host "   curl ${LAMBDA_URL}health" -ForegroundColor White
Write-Host ""
Write-Host "2. Sube el codigo a GitHub" -ForegroundColor Yellow
Write-Host ""
Write-Host "3. Despliega en Amplify:" -ForegroundColor Yellow
Write-Host "   - Ve a: https://console.aws.amazon.com/amplify" -ForegroundColor White
Write-Host "   - Crea nueva app" -ForegroundColor White
Write-Host "   - Conecta tu repositorio" -ForegroundColor White
Write-Host "   - Amplify detectara amplify.yml automaticamente" -ForegroundColor White
Write-Host ""
Write-Host "NOTA: Los datos se almacenan en memoria de Lambda" -ForegroundColor Yellow
Write-Host "      (se pierden al reiniciar, perfecto para demo)" -ForegroundColor Yellow
