# Detección de Objetos en Video

Aplicación Next.js 14 + AWS Rekognition para detectar objetos en videos.

## Recursos AWS

**S3 Bucket**: `demo-rekognition-intexus` (us-east-1)

**Lambda Function**: `video-detection-rekognition`
- ARN: `arn:aws:lambda:us-east-1:963753594188:function:video-detection-rekognition`
- URL: `https://pfkxom4nffl7m25xdbsfqs6e4i0orqiz.lambda-url.us-east-1.on.aws`

**IAM Role**: `lambda-rekognition-role`
- ARN: `arn:aws:iam::963753594188:role/lambda-rekognition-role`

## Setup Local

```bash
npm install
npm run dev
```

Variables de entorno (`.env`):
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
