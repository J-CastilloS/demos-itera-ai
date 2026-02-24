# Despliegue Manual - Infraestructura Minimal

## Configurar credenciales (ejecutar primero)

```powershell
$env:AWS_ACCESS_KEY_ID='AKIA6AZBQZVGKSQEP6PG'
$env:AWS_SECRET_ACCESS_KEY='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'
$env:AWS_REGION='us-east-1'
$env:AWS_PAGER=''
```

## 1. Crear rol IAM

```powershell
aws iam create-role --role-name invoice-processor-lambda-role --assume-role-policy-document file://trust-policy.json --tags "Key=Project,Value=InvoiceProcessor" "Key=Creator,Value=JuanMa"
```

## 2. Adjuntar políticas

```powershell
aws iam attach-role-policy --role-name invoice-processor-lambda-role --policy-arn "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
```

```powershell
aws iam put-role-policy --role-name invoice-processor-lambda-role --policy-name "InvoiceProcessorMinimalPolicy" --policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":[\"textract:AnalyzeDocument\",\"textract:DetectDocumentText\"],\"Resource\":\"*\"},{\"Effect\":\"Allow\",\"Action\":\"bedrock:InvokeModel\",\"Resource\":\"arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-haiku-20240307-v1:0\"}]}"
```

## 3. Esperar 15 segundos para propagación IAM

```powershell
Start-Sleep -Seconds 15
```

## 4. Empaquetar Lambda

```powershell
cd lambda
npm install --production
Compress-Archive -Path * -DestinationPath function.zip -Force
cd ..
```

## 5. Obtener ARN del rol

```powershell
$ROLE_ARN = aws iam get-role --role-name invoice-processor-lambda-role --query 'Role.Arn' --output text
Write-Host "Role ARN: $ROLE_ARN"
```

## 6. Crear función Lambda

```powershell
aws lambda create-function --function-name invoice-processor-function --runtime nodejs20.x --role $ROLE_ARN --handler index.handler --zip-file fileb://lambda/function.zip --timeout 60 --memory-size 512 --tags "Project=InvoiceProcessor,Creator=JuanMa,Purpose=DemoIteraAIMX" --region us-east-1
```

## 7. Crear Function URL

```powershell
aws lambda create-function-url-config --function-name invoice-processor-function --auth-type NONE --cors "AllowOrigins=*,AllowMethods=GET,POST,DELETE,OPTIONS,AllowHeaders=*,MaxAge=300" --region us-east-1
```

## 8. Dar permisos públicos

```powershell
aws lambda add-permission --function-name invoice-processor-function --statement-id FunctionURLAllowPublicAccess --action lambda:InvokeFunctionUrl --principal "*" --function-url-auth-type NONE --region us-east-1
```

## 9. Obtener URL de la Lambda

```powershell
$LAMBDA_URL = aws lambda get-function-url-config --function-name invoice-processor-function --query 'FunctionUrl' --output text
Write-Host "Lambda URL: $LAMBDA_URL"
```

## 10. Actualizar frontend

```powershell
Set-Content -Path "../src/front/.env" -Value "VITE_API_URL=$LAMBDA_URL"
```

## 11. Probar

```powershell
curl "${LAMBDA_URL}health"
```

---

## Limpieza (para borrar todo)

```powershell
aws lambda delete-function-url-config --function-name invoice-processor-function
aws lambda delete-function --function-name invoice-processor-function
aws iam detach-role-policy --role-name invoice-processor-lambda-role --policy-arn "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
aws iam delete-role-policy --role-name invoice-processor-lambda-role --policy-name "InvoiceProcessorMinimalPolicy"
aws iam delete-role --role-name invoice-processor-lambda-role
```
