# Detección de Objetos en Video con AWS Rekognition

Aplicación web para detectar y analizar objetos en videos usando AWS Rekognition, construida con Next.js 14 y AWS Lambda.

## 🏗️ Arquitectura

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Backend**: AWS Lambda (Node.js 20.x)
- **Almacenamiento**: Amazon S3
- **Procesamiento**: AWS Rekognition Video
- **Despliegue**: AWS Amplify

## 📦 Recursos AWS

### S3 Bucket
- **Nombre**: `demo-rekognition-intexus`
- **Región**: `us-east-1`
- **Estructura**:
  - `videos/{videoId}/{filename}` - Videos subidos
  - `metadata/{videoId}.json` - Metadatos y resultados

### Lambda Function
- **Nombre**: `video-detection-rekognition`
- **ARN**: `arn:aws:lambda:us-east-1:963753594188:function:video-detection-rekognition`
- **Runtime**: Node.js 20.x
- **Timeout**: 300 segundos
- **Memoria**: 512 MB
- **URL**: `https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws`

### IAM Role
- **Nombre**: `lambda-rekognition-role`
- **ARN**: `arn:aws:iam::963753594188:role/lambda-rekognition-role`
- **Permisos**:
  - S3: Lectura/Escritura en `demo-rekognition-intexus`
  - Rekognition: StartLabelDetection, GetLabelDetection
  - CloudWatch Logs: Escritura de logs

## 🚀 Configuración Local

### Prerrequisitos
- Node.js 18+
- AWS CLI configurado
- Credenciales AWS con permisos necesarios

### Instalación

1. Clonar el repositorio:
```bash
git clone <repo-url>
cd demos-itera-ai
```

2. Instalar dependencias:
```bash
npm install
```

3. Configurar variables de entorno (`.env`):
```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=tu_access_key
AWS_SECRET_ACCESS_KEY=tu_secret_key
NEXT_PUBLIC_LAMBDA_URL=https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws
```

4. Ejecutar en desarrollo:
```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:3000`

## 📤 Desplegar Lambda

Para actualizar la función Lambda:

```bash
cd lambda
./deploy-simple.ps1
```

Este script:
- Instala dependencias
- Crea el archivo ZIP
- Actualiza la función Lambda
- Configura la Function URL

## 🌐 Desplegar en AWS Amplify

### Configuración de Build

El archivo `amplify.yml` ya está configurado con:
- Build de Next.js
- Variables de entorno necesarias
- Configuración de caché

### Variables de Entorno en Amplify

Configurar en la consola de Amplify:
- `AWS_REGION`: `us-east-1`
- `AWS_ACCESS_KEY_ID`: Tu access key
- `AWS_SECRET_ACCESS_KEY`: Tu secret key
- `NEXT_PUBLIC_LAMBDA_URL`: `https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws`

## 🎯 Funcionalidades

### Detección de Objetos
- Sube videos (formatos soportados: MP4 con codec H.264)
- Procesamiento automático con AWS Rekognition
- Filtrado inteligente de objetos relevantes
- Visualización de resultados en tiempo real

### Objetos Detectados
La aplicación filtra y prioriza objetos de alto valor:
- **Electrónicos**: laptop, computador, teléfono, tablet, cámara
- **Documentos**: cédula, licencia, tarjeta de crédito, pasaporte
- **Accesorios**: reloj, joyas, llaves, billetera
- **Otros**: efectivo, libros, botellas

### Gestión de Videos
- Lista de videos procesados
- Reprocesar videos fallidos o completados
- Eliminar videos
- Ver detalles y resultados de análisis
- Tiempo de procesamiento registrado

## 📊 Flujo de Procesamiento

1. **Upload**: Usuario sube video → S3 (`videos/{videoId}/`)
2. **Inicio**: Frontend llama `/api/upload` → Lambda `/process`
3. **Procesamiento**: Lambda inicia Rekognition job
4. **Polling**: Frontend consulta `/api/status/{videoId}` cada 2s
5. **Resultados**: Lambda obtiene resultados y guarda en S3 (`metadata/{videoId}.json`)
6. **Visualización**: Frontend muestra objetos detectados con timeline

## 🔧 Estructura del Proyecto

```
.
├── src/
│   ├── app/
│   │   ├── api/              # API Routes (proxy a Lambda)
│   │   ├── video/[id]/       # Página de detalles de video
│   │   └── page.tsx          # Página principal
│   ├── components/           # Componentes React
│   ├── lib/                  # Utilidades y hooks
│   └── types/                # Tipos TypeScript
├── lambda/
│   ├── index.js              # Handler de Lambda
│   ├── deploy-simple.ps1     # Script de despliegue
│   └── package.json          # Dependencias Lambda
├── public/                   # Assets estáticos
├── amplify.yml               # Configuración Amplify
└── README.md
```

## 🐛 Troubleshooting

### Video falla con "Unsupported codec/format"
- AWS Rekognition solo soporta videos H.264
- Convertir video con: `ffmpeg -i input.mp4 -c:v libx264 output.mp4`

### Procesamiento toma mucho tiempo
- Tiempo normal: 1-3 minutos para videos típicos
- Depende de la duración y complejidad del video
- AWS Rekognition procesa en la nube (no se puede acelerar)

### Error CORS
- Verificar que las llamadas pasen por `/api/*` routes
- No llamar directamente a Lambda URL desde el frontend

## 📝 Notas

- Los videos se almacenan permanentemente en S3
- Los metadatos persisten entre reinicios de Lambda
- La deduplicación se hace por nombre de archivo
- Los objetos detectados se filtran automáticamente para mostrar solo los relevantes

## 🔐 Seguridad

- Las credenciales AWS deben tener permisos mínimos necesarios
- Lambda Function URL tiene CORS configurado
- Videos en S3 no son públicos (acceso via signed URLs)
- Variables de entorno sensibles en `.env` (no commitear)

## 📄 Licencia

Proyecto de demostración para Itera AI
