# Demo Extractor Inteligente - Sistema de Procesamiento Inteligente de Facturas

Sistema serverless para procesamiento automático de facturas usando AWS Textract y Bedrock (Claude Haiku 4.5).

**Demo exclusiva de Itera AI MX para presentaciones a clientes.**

## Stack Tecnológico

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Lambda serverless (Node.js 20)
- **Almacenamiento**: S3 + DynamoDB
- **IA**: AWS Textract (OCR) + Bedrock (Claude Haiku 4.5)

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

**Tags aplicados a todos los recursos**: 
- `Project: DemoExtractorInteligente`
- `Creator: JuanMa`
- `by: JuanMa`
- `Purpose: Demo de extracción inteligente de facturas con IA`

## Funcionalidades

- ✅ Upload drag & drop de facturas (PDF, PNG, JPG)
- ✅ Procesamiento automático con Textract + Bedrock
- ✅ Validación inteligente de documentos (detecta si NO es una factura)
- ✅ Extracción de datos:
  - Información del proveedor y cliente
  - Número y fechas de factura
  - Items con cantidades y precios
  - Totales, impuestos, descuentos
- ✅ Dashboard con métricas en tiempo real
- ✅ Estadísticas y gráficos interactivos
- ✅ Lista de facturas con filtros
- ✅ Análisis de IA con resumen inteligente
- ✅ Preview de documentos (PDF e imágenes)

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
   - Value: `https://7p4ydcyxpv6jwda3h23lnnueye0cllrk.lambda-url.us-east-1.on.aws/`
7. Click "Save and deploy"

### Opción 2: Desde CLI

```bash
npm install -g @aws-amplify/cli
amplify init
amplify publish
```

## API Endpoints

- `GET /health` - Health check
- `GET /api/invoices` - Listar facturas
- `GET /api/invoices/:id` - Obtener factura
- `GET /api/invoices/:id/preview` - Obtener preview de factura
- `POST /api/invoices/upload` - Subir factura
- `POST /api/invoices/upload-multiple` - Subir múltiples facturas
- `DELETE /api/invoices/:id` - Eliminar factura
- `GET /api/statistics` - Estadísticas
- `GET /api/dashboard` - Dashboard

## Validación de Documentos

El sistema incluye validación inteligente para detectar documentos que NO son facturas:

- Verifica presencia de campos clave (proveedor, cliente, total, items, número, fecha)
- Detecta palabras clave de documentos no válidos (arquitectura, diagramas, etc.)
- Requiere al menos 3 condiciones válidas para aceptar un documento
- Proporciona mensajes de error claros y descriptivos

## Costos Estimados (Capa Gratuita AWS)

- **Lambda**: 1M requests/mes gratis
- **Textract**: 1,000 páginas/mes gratis (3 meses)
- **Bedrock**: ~$0.00025 por request
- **Amplify**: 1,000 build minutes/mes gratis

**Costo estimado**: $0-5/mes

## Estructura del Proyecto

```
demos-itera-ai/
├── docs/                          # Documentación y archivos de prueba
│   ├── arquitectura-aws-diagram.png
│   ├── example1.pdf
│   ├── example2.pdf
│   └── itera-logo.png
├── infrastructure/
│   └── lambda/                    # Código del Lambda
│       ├── index.mjs
│       ├── package.json
│       └── node_modules/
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

Para eliminar toda la infraestructura:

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

- Los datos se almacenan en DynamoDB con persistencia completa
- Los archivos se guardan en S3 con almacenamiento duradero
- Perfecto para demos y producción ligera
- Para producción a gran escala, considera agregar autenticación y monitoreo
- El sistema valida automáticamente que los documentos sean facturas válidas

---

**© 2026 Itera AI MX. Todos los derechos reservados.**  
**Uso exclusivo para demostraciones a clientes.**

