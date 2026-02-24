# Invoice Processor - Sistema de Procesamiento Inteligente de Facturas

Sistema serverless para procesamiento automático de facturas usando AWS Textract y Bedrock (Claude 3 Haiku).

## Arquitectura

```
Frontend (React + Amplify) → Lambda Function URL → Textract + Bedrock
```

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Lambda serverless (Node.js 20)
- **Almacenamiento**: En memoria (sin base de datos)
- **IA**: AWS Textract (OCR) + Bedrock (Claude 3 Haiku)

## Infraestructura AWS Desplegada

### Lambda Function
- **Nombre**: `invoice-processor-function`
- **ARN**: `arn:aws:lambda:us-east-1:963753594188:function:invoice-processor-function`
- **URL**: `https://gulct2sx5sdcwl4kuwxdqbmmem0ewtyg.lambda-url.us-east-1.on.aws`
- **Runtime**: Node.js 20
- **Memoria**: 512 MB
- **Timeout**: 60 segundos

### IAM Role
- **Nombre**: `invoice-processor-lambda-role`
- **ARN**: `arn:aws:iam::963753594188:role/invoice-processor-lambda-role`
- **Permisos**:
  - Lambda Basic Execution
  - Textract: AnalyzeDocument, DetectDocumentText
  - Bedrock: InvokeModel (Claude 3 Haiku)

### Tags Aplicados
- **Project**: InvoiceProcessor
- **Creator**: JuanMa
- **Purpose**: DemoIteraAIMX

### Región
- **AWS Region**: us-east-1 (N. Virginia)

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
