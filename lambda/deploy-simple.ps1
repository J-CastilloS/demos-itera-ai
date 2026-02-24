$FunctionName = "video-detection-rekognition"
$Region = "us-east-1"
$BucketName = "demo-rekognition-intexus"

$env:AWS_ACCESS_KEY_ID = "AKIA6AZBQZVGKSQEP6PG"
$env:AWS_SECRET_ACCESS_KEY = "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"
$env:AWS_DEFAULT_REGION = $Region

Write-Host "Instalando dependencias..." -ForegroundColor Yellow
npm install

Write-Host "Creando ZIP..." -ForegroundColor Yellow
if (Test-Path function.zip) { Remove-Item function.zip }
Compress-Archive -Path index.js,node_modules,package.json -DestinationPath function.zip -Force

Write-Host "Creando rol IAM..." -ForegroundColor Yellow
$roleName = "lambda-rekognition-role"
$roleCheck = aws iam get-role --role-name $roleName 2>&1

if ($LASTEXITCODE -ne 0) {
    aws iam create-role --role-name $roleName --assume-role-policy-document file://trust-policy.json
    aws iam attach-role-policy --role-name $roleName --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
    aws iam attach-role-policy --role-name $roleName --policy-arn arn:aws:iam::aws:policy/AmazonRekognitionFullAccess
    aws iam attach-role-policy --role-name $roleName --policy-arn arn:aws:iam::aws:policy/AmazonS3FullAccess
    Write-Host "Esperando propagacion del rol..." -ForegroundColor Yellow
    Start-Sleep -Seconds 15
}

$roleArn = aws iam get-role --role-name $roleName --query 'Role.Arn' --output text

Write-Host "Creando funcion Lambda..." -ForegroundColor Yellow
$funcCheck = aws lambda get-function --function-name $FunctionName 2>&1

if ($LASTEXITCODE -eq 0) {
    aws lambda update-function-code --function-name $FunctionName --zip-file fileb://function.zip
} else {
    aws lambda create-function `
        --function-name $FunctionName `
        --runtime nodejs20.x `
        --role $roleArn `
        --handler index.handler `
        --zip-file fileb://function.zip `
        --timeout 300 `
        --memory-size 512 `
        --environment "Variables={BUCKET_NAME=$BucketName}"
    Start-Sleep -Seconds 5
}

Write-Host "Configurando Function URL..." -ForegroundColor Yellow
$urlCheck = aws lambda get-function-url-config --function-name $FunctionName 2>&1

if ($LASTEXITCODE -ne 0) {
    aws lambda create-function-url-config `
        --function-name $FunctionName `
        --auth-type NONE `
        --cors "AllowOrigins=*,AllowMethods=*,AllowHeaders=*"
    
    aws lambda add-permission `
        --function-name $FunctionName `
        --statement-id FunctionURLAllowPublicAccess `
        --action lambda:InvokeFunctionUrl `
        --principal "*" `
        --function-url-auth-type NONE
}

$functionUrl = aws lambda get-function-url-config --function-name $FunctionName --query 'FunctionUrl' --output text
$functionUrl = $functionUrl.TrimEnd('/')

Write-Host ""
Write-Host "Lambda URL: $functionUrl" -ForegroundColor Green
Write-Host ""

$envPath = "..\\.env"
$envContent = Get-Content $envPath -Raw
$envContent = $envContent -replace "NEXT_PUBLIC_LAMBDA_URL=.*", "NEXT_PUBLIC_LAMBDA_URL=$functionUrl"
Set-Content $envPath $envContent -NoNewline

Write-Host "Archivo .env actualizado. Reinicia Next.js!" -ForegroundColor Green
