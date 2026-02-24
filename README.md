# Invoice Processor - Demo Serverless Minimal

Demo de procesamiento inteligente de facturas usando AWS Serverless (Lambda + Textract + Bedrock).

## Arquitectura MINIMAL

- **Frontend**: React + TypeScript en AWS Amplify (estático)
- **Backend**: Lambda con Function URL (sin API Gateway, sin DynamoDB, sin S3)
- **Almacenamiento**: En memoria de Lambda (perfecto para demos)
- **IA**: AWS Textract + Bedrock (Claude 3 Haiku)

## ✅ Infraestructura Desplegada

La infraestructura ya está desplegada y funcionando:

- **Lambda URL**: https://gulct2sx5sdcwl4kuwxdqbmmem0ewtyg.lambda-url.us-east-1.on.aws
- **Función**: invoice-processor-function
- **Rol IAM**: invoice-processor-lambda-role
- **Tags**: Project=InvoiceProcessor, Creator=JuanMa, Purpose=DemoIteraAIMX

## Próximos Pasos

### 1. Probar la API

```powershell
curl https://gulct2sx5sdcwl4kuwxdqbmmem0ewtyg.lambda-url.us-east-1.on.aws/health
```

### 2. Desplegar Frontend en Amplify

#### Opción A - Desde Consola (Recomendado):
1. Sube el código a GitHub
2. Ve a [AWS Amplify Console](https://console.aws.amazon.com/amplify)
3. Click en "New app" > "Host web app"
4. Conecta tu repositorio GitHub
5. Amplify detectará `amplify.yml` automáticamente
6. Click en "Save and deploy"

#### Opción B - Desde CLI:
```powershell
npm install -g @aws-amplify/cli
amplify init
amplify publish
```

## Uso

1. Accede a tu URL de Amplify
2. Sube una factura (PDF o imagen)
3. El sistema la procesa automáticamente con Textract + Bedrock
4. Ve los resultados en el dashboard

## Funcionalidades

- ✅ Subida drag & drop de facturas
- ✅ Procesamiento automático con IA
- ✅ Extracción de datos (proveedor, cliente, items, totales)
- ✅ Dashboard con estadísticas
- ✅ Visualizaciones con gráficos
- ✅ 100% serverless (sin servidores que mantener)
- ✅ Sin base de datos (datos en memoria)

## Stack Tecnológico

- React 18 + TypeScript + Vite
- Tailwind CSS + Chart.js
- AWS Lambda (Node.js 20)
- AWS Textract + Bedrock
- AWS Amplify

## Costos

Todo en capa gratuita de AWS:
- Lambda: 1M requests/mes gratis
- Textract: 1,000 páginas/mes gratis (3 meses)
- Bedrock: Pay per use (muy económico con Haiku)
- Amplify: 1,000 build minutes/mes gratis

## Notas Importantes

- Los datos se almacenan en memoria de Lambda
- Los datos se pierden al reiniciar la función (perfecto para demos)
- Para producción, considera agregar DynamoDB o RDS

## Limpieza

Para eliminar todos los recursos:

```powershell
$env:AWS_ACCESS_KEY_ID='AKIA6AZBQZVGKSQEP6PG'
$env:AWS_SECRET_ACCESS_KEY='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'
$env:AWS_REGION='us-east-1'

aws lambda delete-function-url-config --function-name invoice-processor-function
aws lambda delete-function --function-name invoice-processor-function
aws iam detach-role-policy --role-name invoice-processor-lambda-role --policy-arn "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
aws iam delete-role-policy --role-name invoice-processor-lambda-role --policy-name InvoiceProcessorMinimalPolicy
aws iam delete-role --role-name invoice-processor-lambda-role
```

Y elimina la app de Amplify desde la consola.

---

**Demo creada por JuanMa para Itera AI MX**