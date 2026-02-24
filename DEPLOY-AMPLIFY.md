# 🚀 Deployment en AWS Amplify - Paso a Paso

## Prerequisitos
✅ Repositorio conectado a GitHub
✅ Credenciales AWS con permisos completos
✅ Branch `main` lista para deployment

## Paso 1: Configurar Amplify App

1. Ve a [AWS Amplify Console](https://console.aws.amazon.com/amplify/)
2. Click en **"New app"** > **"Host web app"**
3. Selecciona **GitHub** como proveedor
4. Autoriza AWS Amplify a acceder a tu cuenta de GitHub
5. Selecciona tu repositorio: `skillpath-ai` (o el nombre de tu repo)
6. Selecciona la branch: **`main`**
7. Click en **"Next"**

## Paso 2: Configurar Build Settings

Amplify detectará automáticamente el archivo `amplify.yml`. Verifica que la configuración sea:

```yaml
Build command: npm ci
Start command: npm start
Node version: 18
```

Si no lo detecta, copia y pega el contenido de `amplify.yml` manualmente.

Click en **"Next"**

## Paso 3: Configurar Variables de Entorno

IMPORTANTE: Antes de hacer el deployment, configura estas variables:

1. En la pantalla de configuración, busca **"Environment variables"**
2. Click en **"Add environment variable"**
3. Agrega las siguientes variables:

```
AWS_ACCESS_KEY_ID = AKIA6AZBQZVGPPWBMUHK
AWS_SECRET_ACCESS_KEY = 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
AWS_REGION = us-east-1
PORT = 3000
NODE_ENV = production
```

4. Click en **"Save"**

## Paso 4: Iniciar Deployment

1. Revisa toda la configuración
2. Click en **"Save and deploy"**
3. Amplify comenzará a:
   - Clonar el repositorio
   - Instalar dependencias
   - Construir la aplicación
   - Desplegar

⏱️ El primer deployment toma ~5-10 minutos

## Paso 5: Verificar Deployment

Una vez completado:

1. Amplify te dará una URL como: `https://main.xxxxxx.amplifyapp.com`
2. Abre la URL en tu navegador
3. Verifica que la app funcione correctamente
4. Prueba el chatbot con un rol (ej: "Data Engineer")

## Paso 6: Configurar GitHub Actions (Opcional pero Recomendado)

Para CI/CD automático:

1. Ve a tu repositorio en GitHub
2. Settings > Secrets and variables > Actions
3. Click en **"New repository secret"**
4. Agrega estos secrets:
   - Name: `AWS_ACCESS_KEY_ID`, Value: `AKIA6AZBQZVGPPWBMUHK`
   - Name: `AWS_SECRET_ACCESS_KEY`, Value: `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`

Ahora cada push a `main` ejecutará:
- Tests automáticos
- Verificación de build
- Deployment automático en Amplify

## Monitoreo y Logs

### Ver logs de build:
1. Amplify Console > Tu app > Build history
2. Click en cualquier build para ver logs detallados

### Ver logs de runtime:
1. Amplify Console > Tu app > Monitoring
2. O ve a CloudWatch Logs

### Métricas:
- Requests por minuto
- Errores 4xx/5xx
- Latencia promedio

## Troubleshooting

### Build falla:
- Revisa los logs en Amplify Console
- Verifica que `amplify.yml` esté correcto
- Asegúrate de que todas las dependencias estén en `package.json`

### App no inicia:
- Verifica las variables de entorno
- Revisa CloudWatch Logs
- Asegúrate de que el puerto sea 3000

### Errores de AWS Bedrock:
- Verifica que las credenciales tengan permisos de Bedrock
- Confirma que la región sea `us-east-1`
- Revisa que el modelo esté disponible en tu cuenta

## Comandos Útiles

```bash
# Verificar configuración local antes de push
npm run verify

# Ver status de la app
aws amplify list-apps --region us-east-1

# Trigger manual deployment
git push origin main

# Ver logs (requiere AWS CLI)
aws amplify get-app --app-id <APP_ID> --region us-east-1
```

## Próximos Pasos

✅ Configurar dominio personalizado (opcional)
✅ Configurar SSL/HTTPS (automático en Amplify)
✅ Configurar alertas en CloudWatch
✅ Implementar monitoreo de costos
✅ Configurar backups automáticos

## URLs Importantes

- Amplify Console: https://console.aws.amazon.com/amplify/
- CloudWatch Logs: https://console.aws.amazon.com/cloudwatch/
- GitHub Actions: https://github.com/[tu-usuario]/[tu-repo]/actions

---

¿Problemas? Revisa los logs o contacta al equipo de soporte.
