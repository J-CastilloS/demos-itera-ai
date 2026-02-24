# Detección de Objetos en Video

Aplicación Next.js 14 + AWS Rekognition para detectar objetos en videos.

## Arquitectura

```
Usuario
   ↓
[AWS Amplify - Next.js 14]
   ↓ ↓ ↓
   ↓ ↓ └──→ [Lambda Function] ──→ [Rekognition Video]
   ↓ ↓           ↓ ↑                      ↓
   ↓ └─────→ [S3 Bucket] ←────────────────┘
   ↓              ↓
   └──────────────┘
```

**Flujo:**
1. Usuario sube video → Next.js
2. Next.js → S3 (almacena video)
3. Next.js → Lambda (inicia procesamiento)
4. Lambda → Rekognition (StartLabelDetection)
5. Rekognition → S3 (lee video)
6. Lambda → Rekognition (GetLabelDetection)
7. Lambda → S3 (guarda metadata/resultados)
8. Next.js → Lambda (consulta status)
9. Lambda → S3 (lee metadata)
10. Next.js → Usuario (muestra resultados)

## Recursos AWS

**S3 Bucket**: `demo-rekognition-intexus` (us-east-1)
- `videos/{videoId}/{filename}` - Videos
- `metadata/{videoId}.json` - Resultados

**Lambda**: `video-detection-rekognition`
- ARN: `arn:aws:lambda:us-east-1:963753594188:function:video-detection-rekognition`
- URL: `https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws`
- Runtime: Node.js 20.x
- Timeout: 300s
- Memory: 512 MB

**IAM Role**: `lambda-rekognition-role`
- ARN: `arn:aws:iam::963753594188:role/lambda-rekognition-role`
- Permisos: S3, Rekognition, CloudWatch Logs

## Setup Local

```bash
npm install
npm run dev
```

`.env`:
```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=tu_key
AWS_SECRET_ACCESS_KEY=tu_secret
NEXT_PUBLIC_LAMBDA_URL=https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws
```

## Desplegar Lambda

```bash
cd lambda
./deploy-simple.ps1
```

## Amplify

Configurar las mismas variables de entorno en la consola de Amplify.

Branch: `demo-rekognition-intexus`
