param(
    [string]$FunctionName = "video-detection-rekognition",
    [string]$Region = "us-east-1",
    [string]$BucketName = "demo-rekognition-intexus"
)

Write-Host "Desplegando Lambda Function automaticamente..." -ForegroundColor Green

$env:AWS_ACCESS_KEY_ID = "AKIA6AZBQZVGKSQEP6PG"
$env:AWS_SECRET_ACCESS_KEY = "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"
$env:AWS_DEFAULT_REGION = $Region

Write-Host "Verificando AWS CLI..." -ForegroundColor Yellow
try {
    aws --version | Out-Null
} catch {
    Write-Host "AWS CLI no esta instalado" -ForegroundColor Red
    exit 1
}

Write-Host "Verificando bucket S3..." -ForegroundColor Yellow
$bucketExists = aws s3 ls "s3://$BucketName" 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "Creando bucket S3: $BucketName" -ForegroundColor Yellow
    aws s3 mb "s3://$BucketName" --region $Region
}

Write-Host "Instalando dependencias..." -ForegroundColor Yellow
npm install

if ($LASTEXITCODE -ne 0) {
    Write-Host "Error instalando dependencias" -ForegroundColor Red
    exit 1
}

Write-Host "Creando archivo ZIP..." -ForegroundColor Yellow
if (Test-Path function.zip) {
    Remove-Item function.zip
}

Compress-Archive -Path index.js,node_modules,package.json -DestinationPath function.zip -Force

Write-Host "Configurando rol IAM..." -ForegroundColor Yellow
$roleName = "lambda-rekognition-role"
$roleArn = aws iam get-role --role-name $roleName --query 'Role.Arn' --output text 2>&1

if ($LASTEXITCODE -ne 0) {
    Write-Host "Creando rol IAM..." -ForegroundColor Yellow
    
    $trustPolicy = '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
    
    $trustPolicy | Out-File -FilePath trust-policy.json -Encoding utf8
    
    $roleArn = aws iam create-role --role-name $roleName --assume-role-policy-document file://trust-policy.json --query 'Role.Arn' --output text
    
    aws iam attach-role-policy --role-name $roleName --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
    
    aws iam attach-role-policy --role-name $roleName --policy-arn arn:aws:iam::aws:policy/AmazonRekognitionFullAccess
    
    aws iam attach-role-policy --role-name $roleName --policy-arn arn:aws:iam::aws:policy/AmazonS3FullAccess
    
    Remove-Item trust-policy.json
    
    Write-Host "Esperando 10 segundos para que el rol se propague..." -ForegroundColor Yellow
    Start-Sleep -Seconds 10
}

Write-Host "Desplegando funcion Lambda..." -ForegroundColor Yellow
$functionExists = aws lambda get-function --function-name $FunctionName 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "Actualizando funcion existente..." -ForegroundColor Yellow
    aws lambda update-function-code --function-name $FunctionName --zip-file fileb://function.zip
} else {
    Write-Host "Creando nueva funcion..." -ForegroundColor Yellow
    $envVars = "Variables={AWS_REGION=$Region,BUCKET_NAME=$BucketName}"
    aws lambda create-function --function-name $FunctionName --runtime nodejs20.x --role $roleArn --handler index.handler --zip-file fileb://function.zip --timeout 300 --memory-size 512 --environment $envVars
    
    Start-Sleep -Seconds 5
}

Write-Host "Configurando Function URL..." -ForegroundColor Yellow
$urlConfig = aws lambda get-function-url-config --function-name $FunctionName 2>&1

if ($LASTEXITCODE -ne 0) {
    aws lambda create-function-url-config --function-name $FunctionName --auth-type NONE --cors "AllowOrigins=*,AllowMethods=*,AllowHeaders=*,MaxAge=86400"
    
    aws lambda add-permission --function-name $FunctionName --statement-id FunctionURLAllowPublicAccess --action lambda:InvokeFunctionUrl --principal "*" --function-url-auth-type NONE 2>&1 | Out-Null
}

$functionUrl = aws lambda get-function-url-config --function-name $FunctionName --query 'FunctionUrl' --output text

$functionUrl = $functionUrl.TrimEnd('/')

Write-Host ""
Write-Host "Despliegue completado!" -ForegroundColor Green
Write-Host ""
Write-Host "Lambda Function URL:" -ForegroundColor Cyan
Write-Host $functionUrl -ForegroundColor White
Write-Host ""
Write-Host "Actualizando archivo .env..." -ForegroundColor Yellow

$envPath = Join-Path $PSScriptRoot ".." ".env"
$envContent = Get-Content $envPath -Raw
$envContent = $envContent -replace "NEXT_PUBLIC_LAMBDA_URL=.*", "NEXT_PUBLIC_LAMBDA_URL=$functionUrl"
$envContent | Set-Content $envPath -NoNewline

Write-Host "Archivo .env actualizado" -ForegroundColor Green
Write-Host ""
Write-Host "Todo listo! Reinicia tu servidor Next.js" -ForegroundColor Green
