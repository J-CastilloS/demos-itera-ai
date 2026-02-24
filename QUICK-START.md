# Quick Start Guide

## 🚀 Inicio Rápido (5 minutos)

### 1. Ejecutar Frontend Localmente

```powershell
cd src/front
npm install
npm run dev
```

Abre: http://localhost:5173

### 2. Probar API

```powershell
.\test-api.ps1
```

### 3. Probar Upload de Factura

Abre `test-upload.html` en tu navegador y sube una factura.

## 📋 Comandos Útiles

### Frontend
```powershell
# Desarrollo
npm run dev

# Build para producción
npm run build

# Preview del build
npm run preview
```

### Testing
```powershell
# Test API endpoints
.\test-api.ps1

# Test upload (abrir en navegador)
start test-upload.html
```

### Despliegue
```powershell
# Ver infraestructura desplegada
$env:AWS_PAGER=''
$env:AWS_ACCESS_KEY_ID='AKIA6AZBQZVGKSQEP6PG'
$env:AWS_SECRET_ACCESS_KEY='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'
$env:AWS_REGION='us-east-1'

aws lambda get-function --function-name invoice-processor-function
aws lambda get-function-url-config --function-name invoice-processor-function
```

## 🔗 URLs Importantes

- **Frontend Local**: http://localhost:5173
- **Lambda API**: https://gulct2sx5sdcwl4kuwxdqbmmem0ewtyg.lambda-url.us-east-1.on.aws
- **Health Check**: https://gulct2sx5sdcwl4kuwxdqbmmem0ewtyg.lambda-url.us-east-1.on.aws/health

## 📚 Documentación

- `README.md` - Documentación principal
- `TESTING.md` - Guía de pruebas
- `AMPLIFY-DEPLOY.md` - Desplegar en Amplify
- `PROJECT-SUMMARY.md` - Resumen completo
- `infrastructure/DEPLOY.md` - Despliegue de infraestructura

## 🎯 Flujo de Trabajo

1. **Desarrollo Local**
   - Ejecuta frontend: `npm run dev`
   - Prueba con test-upload.html
   - Verifica en http://localhost:5173

2. **Desplegar en Amplify**
   - Sube a GitHub
   - Conecta en Amplify Console
   - Espera el build automático

3. **Probar en Producción**
   - Abre URL de Amplify
   - Sube facturas reales
   - Verifica procesamiento

## ⚡ Troubleshooting Rápido

### Frontend no inicia
```powershell
cd src/front
Remove-Item -Recurse -Force node_modules
npm install
npm run dev
```

### API no responde
```powershell
# Verificar Lambda
aws lambda get-function --function-name invoice-processor-function

# Ver logs
aws logs tail /aws/lambda/invoice-processor-function --follow
```

### CORS error
- La Lambda ya tiene CORS configurado
- Verifica que VITE_API_URL esté correcto en .env

## 🎉 Demo Lista

Tu demo está lista cuando:
- ✅ Frontend corre en localhost:5173
- ✅ API responde en /health
- ✅ Puedes subir y procesar facturas
- ✅ Dashboard muestra estadísticas

## 📞 Soporte

Ver documentación completa en:
- README.md
- PROJECT-SUMMARY.md
- TESTING.md
