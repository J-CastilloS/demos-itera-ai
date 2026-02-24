# Desplegar en AWS Amplify

## Opción 1: Desde la Consola (Recomendado)

### Paso 1: Subir a GitHub

```powershell
git add .
git commit -m "Deploy invoice processor to Amplify"
git push origin main
```

### Paso 2: Crear App en Amplify

1. Ve a [AWS Amplify Console](https://console.aws.amazon.com/amplify/home?region=us-east-1)
2. Click en "New app" > "Host web app"
3. Selecciona "GitHub" como proveedor
4. Autoriza AWS Amplify a acceder a tu cuenta de GitHub
5. Selecciona tu repositorio y rama (main/master)
6. Click en "Next"

### Paso 3: Configurar Build

Amplify detectará automáticamente `amplify.yml`. Verifica que la configuración sea:

```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - cd src/front
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: src/front/dist
    files:
      - '**/*'
  cache:
    paths:
      - src/front/node_modules/**/*
```

### Paso 4: Variables de Entorno

En "Advanced settings", agrega:
- Key: `VITE_API_URL`
- Value: `https://gulct2sx5sdcwl4kuwxdqbmmem0ewtyg.lambda-url.us-east-1.on.aws`

### Paso 5: Deploy

1. Click en "Save and deploy"
2. Espera 3-5 minutos
3. Amplify te dará una URL como: `https://main.xxxxx.amplifyapp.com`

## Opción 2: Desde CLI

### Instalar Amplify CLI

```powershell
npm install -g @aws-amplify/cli
```

### Configurar Credenciales

```powershell
$env:AWS_ACCESS_KEY_ID='AKIA6AZBQZVGKSQEP6PG'
$env:AWS_SECRET_ACCESS_KEY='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'
$env:AWS_REGION='us-east-1'
```

### Inicializar y Desplegar

```powershell
amplify init
# Responde las preguntas:
# - Enter a name for the project: invoice-processor
# - Enter a name for the environment: prod
# - Choose your default editor: Visual Studio Code
# - Choose the type of app: javascript
# - What javascript framework: react
# - Source Directory Path: src/front/src
# - Distribution Directory Path: src/front/dist
# - Build Command: npm run build
# - Start Command: npm run dev

amplify add hosting
# Selecciona: Hosting with Amplify Console

amplify publish
```

## Verificar Despliegue

1. Abre la URL de Amplify
2. Prueba subir una factura
3. Verifica que se procese correctamente
4. Revisa estadísticas y dashboard

## Configurar Dominio Personalizado (Opcional)

1. En Amplify Console, ve a "Domain management"
2. Click en "Add domain"
3. Sigue las instrucciones para configurar tu dominio

## Monitoreo

- **Logs**: En Amplify Console > "Build history"
- **Métricas**: En Amplify Console > "Monitoring"
- **Lambda Logs**: CloudWatch > Log groups > `/aws/lambda/invoice-processor-function`

## Troubleshooting

### Error: Build failed
- Verifica que `amplify.yml` esté en la raíz del proyecto
- Verifica que las rutas sean correctas (`src/front/dist`)

### Error: API no responde
- Verifica que `VITE_API_URL` esté configurada correctamente
- Verifica que la Lambda Function URL sea accesible

### Error: CORS
- La Lambda ya tiene CORS configurado para `*`
- Si persiste, verifica en CloudWatch logs

## Costos

- **Amplify**: 1,000 build minutes/mes gratis
- **Hosting**: 15 GB almacenamiento + 15 GB transferencia/mes gratis
- Después: ~$0.01 por build minute, ~$0.15 por GB transferencia

## Tags Aplicados

Todos los recursos tienen estos tags:
- Project: InvoiceProcessor
- Creator: JuanMa
- Purpose: DemoIteraAIMX
