# Testing Guide - Invoice Processor

## Estado Actual

✅ Infraestructura desplegada en AWS
✅ Frontend corriendo localmente en http://localhost:5173
✅ API funcionando correctamente
✅ Todos los endpoints respondiendo

## Endpoints Disponibles

### Lambda Function URL
```
https://gulct2sx5sdcwl4kuwxdqbmmem0ewtyg.lambda-url.us-east-1.on.aws
```

### Endpoints Activos

1. **Health Check**
   - GET `/health`
   - Respuesta: `{"status":"OK","timestamp":"..."}`

2. **Get All Invoices**
   - GET `/api/invoices`
   - Respuesta: `{"success":true,"data":[...]}`

3. **Get Invoice by ID**
   - GET `/api/invoices/:id`
   - Respuesta: `{"success":true,"data":{...}}`

4. **Upload Invoice**
   - POST `/api/invoices/upload`
   - Body: `{"fileData":"base64...","fileName":"invoice.pdf"}`
   - Procesa con Textract + Bedrock

5. **Delete Invoice**
   - DELETE `/api/invoices/:id`
   - Respuesta: `{"success":true}`

6. **Statistics**
   - GET `/api/statistics`
   - Respuesta: Estadísticas completas

7. **Dashboard**
   - GET `/api/dashboard`
   - Respuesta: Métricas del dashboard

## Pruebas Locales

### 1. Ejecutar Frontend
```powershell
cd src/front
npm run dev
```
Abre: http://localhost:5173

### 2. Probar API
```powershell
.\test-api.ps1
```

### 3. Probar Upload
1. Abre `test-upload.html` en el navegador
2. Sube una factura (PDF o imagen)
3. Espera 10-30 segundos
4. Ve los datos extraídos

## Funcionalidades Probadas

✅ Health check
✅ Listar facturas
✅ Obtener factura por ID
✅ Eliminar factura
✅ Estadísticas
✅ Dashboard
✅ Upload de facturas (pendiente de probar con archivo real)

## Próximos Pasos

1. **Probar Upload con Factura Real**
   - Usa test-upload.html
   - Sube un PDF o imagen de factura
   - Verifica extracción de datos

2. **Probar Frontend Completo**
   - Navega por todas las secciones
   - Prueba drag & drop
   - Verifica gráficos y estadísticas

3. **Desplegar en Amplify**
   - Sube código a GitHub
   - Conecta repositorio en Amplify Console
   - Verifica despliegue automático

## Notas

- Los datos se almacenan en memoria de Lambda
- Los datos se pierden al reiniciar la función
- Perfecto para demos, no para producción
- Para producción, agregar DynamoDB o RDS

## Recursos AWS Desplegados

- **Lambda Function**: invoice-processor-function
- **IAM Role**: invoice-processor-lambda-role
- **Function URL**: Pública, sin autenticación
- **Tags**: Project=InvoiceProcessor, Creator=JuanMa, Purpose=DemoIteraAIMX

## Limpieza

Para eliminar todos los recursos:
```powershell
# Ver DEPLOY.md sección "Limpieza"
```
