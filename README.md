# Invoice Processor - Sistema de Procesamiento Inteligente de Facturas

Sistema serverless para procesamiento automático de facturas usando AWS Textract y Bedrock (Claude 3 Haiku).

## Stack Tecnológico

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Lambda serverless (Node.js 20)
- **Almacenamiento**: S3 + DynamoDB
- **IA**: AWS Textract (OCR) + Bedrock (Claude 3 Sonnet)

## Arquitectura

![Arquitectura AWS](examples/arquitectura-aws-diagram.png)

## Recursos AWS Desplegados

| Recurso | ID | Región |
|---------|-----|--------|
| Lambda Function | `invoice-processor-function` | us-east-1 |
| Lambda Function URL | `https://gulct2sx5sdcwl4kuwxdqbmmem0ewtyg.lambda-url.us-east-1.on.aws` | us-east-1 |
| DynamoDB Table | `invoice-processor-table` | us-east-1 |
| S3 Bucket | `invoice-processor-files-963753594188` | us-east-1 |
| IAM Role | `invoice-processor-lambda-role` | us-east-1 |
| Bedrock Model | `anthropic.claude-3-sonnet-20240229-v1:0` | us-east-1 |

**Tag aplicado a todos los recursos**: `Purpose: Demo hecha por JuanMa para la site MX de IA`

## Desarrollo Local

### Requisitos
- Node.js 18+
- npm o yarn

### Instalación

```bash
cd src/front
npm install
```

### Ejecutar en desarrollo

```bash
npm run dev
```

Abre http://localhost:5173

### Build para producción

```bash
npm run build
```

## Despliegue en AWS Amplify

### Opción 1: Desde Consola (Recomendado)

1. Sube el código a GitHub
2. Ve a [AWS Amplify Console](https://console.aws.amazon.com/amplify/home?region=us-east-1)
3. Click "New app" > "Host web app"
4. Conecta tu repositorio GitHub
5. Amplify detectará `amplify.yml` automáticamente
6. Agrega variable de entorno:
   - Key: `VITE_API_URL`
   - Value: `https://gulct2sx5sdcwl4kuwxdqbmmem0ewtyg.lambda-url.us-east-1.on.aws`
7. Click "Save and deploy"

### Opción 2: Desde CLI

```bash
npm install -g @aws-amplify/cli
amplify init
amplify publish
```

## Funcionalidades

- ✅ Upload drag & drop de facturas (PDF, PNG, JPG)
- ✅ Procesamiento automático con Textract + Bedrock
- ✅ Extracción de datos:
  - Información del proveedor y cliente
  - Número y fechas de factura
  - Items con cantidades y precios
  - Totales, impuestos, descuentos
- ✅ Dashboard con métricas en tiempo real
- ✅ Estadísticas y gráficos interactivos
- ✅ Lista de facturas con filtros

## API Endpoints

- `GET /health` - Health check
- `GET /api/invoices` - Listar facturas
- `GET /api/invoices/:id` - Obtener factura
- `POST /api/invoices/upload` - Subir factura
- `DELETE /api/invoices/:id` - Eliminar factura
- `GET /api/statistics` - Estadísticas
- `GET /api/dashboard` - Dashboard

## Costos Estimados (Capa Gratuita AWS)

- **Lambda**: 1M requests/mes gratis
- **Textract**: 1,000 páginas/mes gratis (3 meses)
- **Bedrock**: ~$0.00025 por request
- **Amplify**: 1,000 build minutes/mes gratis

**Costo estimado**: $0-5/mes

## Limpieza de Recursos

Para eliminar toda la infraestructura:

```bash
# Configurar credenciales
$env:AWS_ACCESS_KEY_ID='YOUR_KEY'
$env:AWS_SECRET_ACCESS_KEY='YOUR_SECRET'
$env:AWS_REGION='us-east-1'

# Eliminar Lambda
aws lambda delete-function-url-config --function-name invoice-processor-function
aws lambda delete-function --function-name invoice-processor-function

# Eliminar IAM Role
aws iam detach-role-policy --role-name invoice-processor-lambda-role --policy-arn "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
aws iam delete-role-policy --role-name invoice-processor-lambda-role --policy-name InvoiceProcessorMinimalPolicy
aws iam delete-role --role-name invoice-processor-lambda-role
```

Y elimina la app de Amplify desde la consola.

## Notas

- Los datos se almacenan en memoria de Lambda (se pierden al reiniciar)
- Perfecto para demos, no para producción
- Para producción, considera agregar DynamoDB o RDS

---

**Creado por JuanMa para Itera AI MX**
