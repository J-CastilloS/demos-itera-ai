# Demo Extractor Inteligente - Sistema de Procesamiento Inteligente de Facturas

Sistema serverless para procesamiento automático de facturas usando AWS Textract y Bedrock (Claude Haiku 4.5).

Demo exclusiva de Itera AI MX para presentaciones a clientes.

## Demo en Vivo

URL de la aplicación: https://demo-extractor-inteligente.d3lcd1epx9jbvd.amplifyapp.com/

## Stack Tecnológico

- Frontend: React 18 + TypeScript + Vite + Tailwind CSS
- Backend: Lambda serverless (Node.js 20)
- Almacenamiento: S3 + DynamoDB
- IA: AWS Textract (OCR) + Bedrock (Claude Haiku 4.5)
- IaC: AWS CDK (TypeScript)
- Hosting: AWS Amplify

## Arquitectura

![Arquitectura AWS](docs/arquitectura-aws-diagram.png)

## Recursos AWS Desplegados

| Recurso | ID | Región |
|---------|-----|--------|
| Lambda Function | `demo-extractor-inteligente-itera-juanma-lambda` | us-east-1 |
| Lambda Function URL | `https://7p4ydcyxpv6jwda3h23lnnueye0cllrk.lambda-url.us-east-1.on.aws/` | us-east-1 |
| DynamoDB Table | `demo-extractor-inteligente-itera-juanma-dynamodb` | us-east-1 |
| S3 Bucket | `demo-extractor-inteligente-itera-juanma-s3-963753594188` | us-east-1 |
| IAM Role | `demo-extractor-inteligente-itera-juanma-lambda-role` | us-east-1 |
| Bedrock Model | `us.anthropic.claude-haiku-4-5-20251001-v1:0` (Claude Haiku 4.5 inference profile) | us-east-1 |
| Amplify App | `https://demo-extractor-inteligente.d3lcd1epx9jbvd.amplifyapp.com/` | us-east-1 |

Tags aplicados a todos los recursos:
- `Project: DemoExtractorInteligente`
- `Creator: JuanMa`
- `by: JuanMa`
- `Purpose: Demo de extracción inteligente de facturas con IA`

## Funcionalidades

- Carga drag & drop de facturas (PDF, PNG, JPG), individual o múltiple
- Procesamiento automático con Textract + Bedrock
- Extracción de texto en cascada con métodos de respaldo para máxima compatibilidad de PDF:
  1. Textract AnalyzeDocument (FORMS + TABLES)
  2. Textract DetectDocumentText (solo texto)
  3. Textract DetectDocumentText basado en S3
  4. Para PDF: Textract asíncrono (StartDocumentTextDetection), que soporta PDF multipágina y escaneados (OCR)
  5. Para imágenes: Rekognition DetectText
  6. Último recurso para PDF con capa de texto: extracción directa con `pdf-parse`
- Validación inteligente de documentos para detectar archivos que no son facturas
- Extracción de datos:
  - Información del proveedor y cliente
  - Número y fechas de factura
  - Items con cantidades y precios
  - Totales, impuestos, descuentos
- Lista de facturas con filtros por estado
- Selección múltiple para eliminación por lotes
- Dashboard con métricas en tiempo real
- Estadísticas y gráficos interactivos
- Preview de documentos (PDF e imágenes)

## Procesamiento de Cargas Múltiples

La carga de varios archivos se realiza enviando cada documento de forma individual al endpoint `/api/invoices/upload`, con un máximo de 3 cargas en paralelo. Este enfoque evita el límite de 6 MB por solicitud de las Lambda Function URLs, que se superaba al empaquetar múltiples archivos en base64 dentro de una sola petición. El frontend muestra el progreso de forma incremental y reporta cada archivo de manera independiente.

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

## Despliegue del Backend (Lambda)

El código del Lambda se empaqueta y despliega con el script incluido:

```bash
cd infra/lambda
npm install
./deploy.sh
```

Para actualizar la infraestructura y los permisos IAM con AWS CDK:

```bash
cd infra/cdk
npm install
npx cdk bootstrap  # Solo la primera vez
npm run deploy
```

## Despliegue del Frontend (AWS Amplify)

Amplify realiza el despliegue automático a partir de cada push al repositorio conectado, usando la configuración de `amplify.yml`.

### Configuración inicial

1. Sube el código a GitHub.
2. Ve a la [consola de AWS Amplify](https://console.aws.amazon.com/amplify/home?region=us-east-1).
3. Selecciona "New app" > "Host web app".
4. Conecta el repositorio de GitHub.
5. Amplify detectará `amplify.yml` automáticamente.
6. Agrega la variable de entorno:
   - Key: `VITE_API_URL`
   - Value: `https://7p4ydcyxpv6jwda3h23lnnueye0cllrk.lambda-url.us-east-1.on.aws/`
7. Selecciona "Save and deploy".

## API Endpoints

- `GET /health` - Health check
- `GET /api/invoices` - Listar facturas
- `GET /api/invoices/:id` - Obtener factura
- `GET /api/invoices/:id/preview` - Obtener preview de factura
- `POST /api/invoices/upload` - Subir factura
- `DELETE /api/invoices/:id` - Eliminar factura
- `GET /api/statistics` - Estadísticas
- `GET /api/dashboard` - Dashboard

## Validación de Documentos

El sistema incluye validación para detectar documentos que no son facturas:

- Verifica la presencia de campos clave: proveedor, cliente, total, items, número, fecha, subtotal e impuestos.
- Requiere al menos 2 campos válidos para aceptar el documento como factura.
- Detecta documentos técnicos (diagramas de arquitectura, etc.) mediante frases específicas y los descarta.
- Proporciona mensajes de error claros y descriptivos.

## Costos Estimados (Capa Gratuita AWS)

- Lambda: 1M requests/mes gratis
- Textract: 1,000 páginas/mes gratis (3 meses)
- Bedrock: aproximadamente $0.00025 por request
- Amplify: 1,000 build minutes/mes gratis

Costo estimado: $0-5/mes

## Estructura del Proyecto

```
demos-itera-ai/
├── docs/                          # Documentación y archivos de prueba
│   ├── arquitectura-aws-diagram.png
│   ├── example1.pdf
│   ├── example2.pdf
│   └── itera-logo.png
├── infra/
│   ├── lambda/                    # Código del Lambda
│   │   ├── index.mjs
│   │   ├── deploy.sh
│   │   ├── package.json
│   │   └── node_modules/
│   └── cdk/                       # IaC con AWS CDK
│       ├── bin/app.ts
│       ├── lib/demo-extractor-stack.ts
│       ├── cdk.json
│       └── package.json
├── src/
│   └── front/                     # Frontend React
│       ├── src/
│       │   ├── components/
│       │   ├── services/
│       │   ├── types/
│       │   └── main.tsx
│       ├── package.json
│       └── vite.config.ts
├── amplify.yml                    # Configuración de Amplify
├── package.json                   # Scripts de conveniencia
└── README.md
```

## Limpieza de Recursos

```bash
cd infra/cdk && npm run destroy
```

O manualmente:

```bash
# Configurar región
export AWS_REGION='us-east-1'

# Eliminar Lambda
aws lambda delete-function-url-config --function-name demo-extractor-inteligente-itera-juanma-lambda
aws lambda delete-function --function-name demo-extractor-inteligente-itera-juanma-lambda

# Eliminar DynamoDB
aws dynamodb delete-table --table-name demo-extractor-inteligente-itera-juanma-dynamodb

# Eliminar S3 (vaciar primero)
aws s3 rm s3://demo-extractor-inteligente-itera-juanma-s3-963753594188 --recursive
aws s3api delete-bucket --bucket demo-extractor-inteligente-itera-juanma-s3-963753594188

# Eliminar IAM Role
aws iam detach-role-policy --role-name demo-extractor-inteligente-itera-juanma-lambda-role --policy-arn "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
aws iam delete-role-policy --role-name demo-extractor-inteligente-itera-juanma-lambda-role --policy-name ExtractorInteligenteLambdaPolicy
aws iam delete-role --role-name demo-extractor-inteligente-itera-juanma-lambda-role
```

Y elimina la app de Amplify desde la consola.

## Notas

- Los datos se almacenan en DynamoDB con persistencia completa.
- Los archivos se guardan en S3 con almacenamiento duradero.
- Apto para demos y producción ligera.
- Para producción a gran escala, considera agregar autenticación y monitoreo.
- El sistema valida automáticamente que los documentos sean facturas válidas.

---

© 2026 Itera AI MX. Todos los derechos reservados.
Uso exclusivo para demostraciones a clientes.
