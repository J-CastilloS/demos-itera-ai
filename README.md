# SkillPath AI - Asistente de Capacitación Técnica

> Demo desarrollada por **JuanMa** para el sitio de **ItERA De IA**

Asistente inteligente de capacitación técnica que genera trayectorias de aprendizaje personalizadas, proyectos prácticos, tests de competencias y recomendaciones de CV usando AWS Bedrock (Claude 3.5 Sonnet).

## Demo en Vivo

**URL:** https://demo-asistente-capacitacion.d23cgxbjapz4ov.amplifyapp.com

## IDs de Servicios AWS

### AWS Amplify
- **App ID:** `d23cgxbjapz4ov`
- **App Name:** `skillpath-ai`
- **Domain:** `d23cgxbjapz4ov.amplifyapp.com`
- **Branch:** `demo-asistente-capacitacion` (PRODUCTION)
- **Repository:** `https://github.com/juancastillo-cpu/demos-itera-ai`
- **ARN:** `arn:aws:amplify:us-east-1:963753594188:apps/d23cgxbjapz4ov`

### AWS Lambda
- **Function Name:** `skillpath-ai-backend`
- **Function ARN:** `arn:aws:lambda:us-east-1:963753594188:function:skillpath-ai-backend`
- **Function URL:** `https://6c2bvlrkwncrto2xx6gljekbsa0ywmtw.lambda-url.us-east-1.on.aws/`
- **Runtime:** `nodejs18.x`
- **Memory:** `512 MB`
- **Timeout:** `60 seconds`
- **Role:** `lambda_basic_execution`

### AWS Bedrock
- **Model:** `anthropic.claude-3.5-sonnet-20241022-v2:0`
- **Region:** `us-east-1`
- **Service:** Amazon Bedrock Runtime

### AWS IAM
- **Lambda Execution Role:** `lambda_basic_execution`
- **Amplify Backend Role:** `amplifyconsole-backend-role`
- **Required Policies:** `AmazonBedrockFullAccess`

### AWS CloudWatch
- **Log Group:** `/aws/lambda/skillpath-ai-backend`
- **Region:** `us-east-1`

## Características

- **Trayectorias Personalizadas**: Genera planes de capacitación específicos por rol técnico
- **Proyectos Prácticos**: 3 proyectos progresivos (Básico → Intermedio → Avanzado)
- **Tests de Competencias**: Evaluación técnica con preguntas y escenarios prácticos
- **Alineación de CV**: Recomendaciones para optimizar tu CV según el rol objetivo
- **Exportación PDF**: Descarga tu trayectoria de capacitación en PDF

## Arquitectura

![Arquitectura SkillPath AI](docs/skillpath-ai-architecture.png)

## Stack Tecnológico

### Frontend
- HTML5, CSS3, JavaScript (Vanilla)
- jsPDF (generación de PDFs)
- PDF.js (lectura de PDFs)
- Diseño responsive mobile-first

### Backend
- AWS Lambda (Node.js 18)
- Lambda Function URL (sin API Gateway)
- AWS Bedrock Runtime
- Claude 3.5 Sonnet v2 (modelo de IA)

### Infraestructura
- AWS Amplify (hosting y CI/CD)
- AWS IAM (permisos y roles)
- CloudWatch Logs (monitoreo)
- GitHub (control de versiones)

## Estructura del Proyecto

```
.
├── public/                    # Frontend
│   ├── index.html            # Página principal
│   ├── app.js                # Lógica de la aplicación
│   ├── styles.css            # Estilos
│   └── config.js             # Configuración de API
├── lambda-package/           # Backend Lambda
│   ├── index.js              # Handler principal
│   ├── package.json          # Dependencias
│   └── node_modules/         # Módulos de Node.js
├── examples/                 # PDFs de ejemplo
├── amplify.yml               # Configuración de Amplify
└── README.md                 # Este archivo
```

## Despliegue

### Prerrequisitos
- Cuenta de AWS con acceso a Bedrock
- AWS CLI configurado
- Node.js 18+ instalado
- Git instalado

### Pasos de Despliegue

1. **Clonar el repositorio**
```bash
git clone https://github.com/juancastillo-cpu/demos-itera-ai.git
cd demos-itera-ai
git checkout demo-asistente-capacitacion
```

2. **Configurar permisos de Bedrock**
```bash
# Crear rol de Lambda con permisos de Bedrock
aws iam attach-role-policy \
  --role-name lambda_basic_execution \
  --policy-arn arn:aws:iam::aws:policy/AmazonBedrockFullAccess
```

3. **Desplegar Lambda**
```bash
cd lambda-package
npm install
cd ..
Compress-Archive -Path lambda-package/* -DestinationPath lambda-function.zip -Force

aws lambda create-function \
  --function-name skillpath-ai-backend \
  --runtime nodejs18.x \
  --role arn:aws:iam::YOUR_ACCOUNT:role/lambda_basic_execution \
  --handler index.handler \
  --zip-file fileb://lambda-function.zip \
  --timeout 60 \
  --memory-size 512
```

4. **Crear Lambda Function URL**
```bash
aws lambda create-function-url-config \
  --function-name skillpath-ai-backend \
  --auth-type NONE \
  --cors AllowOrigins="*",AllowMethods="*",AllowHeaders="*"
```

5. **Actualizar configuración del frontend**
```javascript
// public/config.js
const API_CONFIG = {
  baseURL: 'https://6c2bvlrkwncrto2xx6gljekbsa0ywmtw.lambda-url.us-east-1.on.aws'
};
```

6. **Desplegar en Amplify**
```bash
# Conectar repositorio de GitHub con Amplify
# Configurar branch: demo-asistente-capacitacion
# Amplify detectará automáticamente amplify.yml
```

## Desarrollo Local

### Opción 1: Servidor Python (Recomendado - No requiere Node.js)

```bash
# Ejecutar servidor de desarrollo
python3 server.py

# La aplicación estará disponible en http://localhost:8000
```

### Opción 2: Servidor Node.js (Requiere Node.js instalado)

```bash
# Instalar dependencias
npm install

# Ejecutar servidor de desarrollo
npm start

# La aplicación estará disponible en http://localhost:8000
```

### Opción 3: Cualquier servidor HTTP estático

```bash
# Con Python (alternativa)
cd public
python3 -m http.server 8000

# Con PHP
cd public
php -S localhost:8000

# Con npx (si tienes Node.js)
npx serve public -p 8000
```

**Nota**: El frontend es completamente estático y se conecta al backend Lambda desplegado en AWS. No es necesario ejecutar el backend localmente para desarrollo del frontend.

## Costos Estimados

- **AWS Lambda**: ~$0.20/millón de invocaciones
- **Amazon Bedrock (Claude 3.5 Sonnet)**: 
  - Input: $3.00 por millón de tokens
  - Output: $15.00 por millón de tokens
- **AWS Amplify**: $0.01 por GB servido + $0.01 por minuto de build
- **Estimado mensual (1000 usuarios)**: ~$5-10 USD

## Casos de Uso

1. **Profesionales en Transición**: Planificar cambio de carrera técnica
2. **Estudiantes**: Crear roadmap de aprendizaje estructurado
3. **Empresas**: Capacitar equipos en nuevas tecnologías
4. **Freelancers**: Identificar gaps de conocimiento y certificaciones

## Seguridad

- Lambda Function URL con CORS configurado
- Sin autenticación (demo pública)
- Rate limiting a nivel de AWS
- Logs en CloudWatch para auditoría
- Sin almacenamiento de datos personales

## Mejoras Futuras

- [ ] Autenticación con AWS Cognito
- [ ] Base de datos DynamoDB para guardar trayectorias
- [ ] Integración con LinkedIn para análisis de CV
- [ ] Comparación de múltiples modelos de IA
- [ ] Sistema de recomendaciones basado en tendencias del mercado
- [ ] API REST con API Gateway para mejor control

## Contribuciones

Este es un proyecto de demostración. Para sugerencias o mejoras, contacta a JuanMa.

## Licencia

Proyecto de demostración para ItERA De IA. Todos los derechos reservados.

## Autor

**JuanMa**
- Demo para: ItERA De IA
- GitHub: [@juancastillo-cpu](https://github.com/juancastillo-cpu)

## Agradecimientos

- AWS Bedrock por el acceso a Claude 3.5 Sonnet
- Anthropic por el modelo Claude
- AWS Amplify por el hosting simplificado
- ItERA De IA por la oportunidad de crear esta demo

---

**Nota**: Esta es una aplicación de demostración. Para uso en producción, se recomienda implementar autenticación, rate limiting adicional, y monitoreo avanzado.
