# Deployment Guide - SkillPath AI

## AWS Amplify Deployment

### Configuración Inicial

1. **Conectar repositorio a Amplify:**
   - Ve a AWS Amplify Console
   - Click en "New app" > "Host web app"
   - Selecciona GitHub y autoriza
   - Selecciona tu repositorio y la branch `main`

2. **Variables de entorno en Amplify:**
   - En Amplify Console, ve a "Environment variables"
   - Agrega las siguientes variables:
     ```
     AWS_ACCESS_KEY_ID=AKIA6AZBQZVGPPWBMUHK
     AWS_SECRET_ACCESS_KEY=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
     AWS_REGION=us-east-1
     PORT=3000
     NODE_ENV=production
     ```

3. **Build settings:**
   - Amplify detectará automáticamente el archivo `amplify.yml`
   - Si no, usa esta configuración:
     - Build command: `npm ci`
     - Start command: `npm start`
     - Node version: 18

### GitHub Actions CI/CD

El workflow está configurado en `.github/workflows/deploy.yml`

**Configurar secrets en GitHub:**
1. Ve a tu repositorio > Settings > Secrets and variables > Actions
2. Agrega estos secrets:
   - `AWS_ACCESS_KEY_ID`
   - `AWS_SECRET_ACCESS_KEY`

**El workflow se ejecuta automáticamente:**
- Cada push a la branch `main`
- Instala dependencias
- Ejecuta tests (si existen)
- Configura credenciales AWS
- Amplify detecta el push y despliega automáticamente

### Monitoreo

- **Amplify Console:** Ver logs de build y deployment
- **CloudWatch:** Logs de la aplicación en ejecución
- **URL de la app:** Disponible en Amplify Console después del primer deployment

### Comandos útiles

```bash
# Ver logs de Amplify
aws amplify list-apps

# Trigger manual deployment
git push origin main

# Ver status del deployment
# (desde Amplify Console)
```

### Troubleshooting

- Si el build falla, revisa los logs en Amplify Console
- Verifica que las variables de entorno estén configuradas
- Asegúrate de que el puerto 3000 esté disponible
- Revisa que las credenciales AWS tengan los permisos necesarios
