# Arquitectura de SkillPath AI

## Diagrama de Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                         USUARIOS                                 │
│                    (Navegador Web/Mobile)                        │
└────────────────────────┬────────────────────────────────────────┘
                         │ HTTPS
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                      AWS AMPLIFY                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Frontend Hosting                                         │  │
│  │  - HTML, CSS, JavaScript                                  │  │
│  │  - jsPDF, PDF.js                                          │  │
│  │  - CI/CD automático desde GitHub                          │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────┬────────────────────────────────────────┘
                         │ API Calls (HTTPS)
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                   AWS LAMBDA FUNCTION                            │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Backend API (Node.js 18)                                 │  │
│  │  - Lambda Function URL (sin API Gateway)                  │  │
│  │  - 7 endpoints REST                                       │  │
│  │  - Timeout: 60s, Memory: 512MB                            │  │
│  │  - IAM Role con permisos Bedrock                          │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────┬───────────────────────────────┬────────────────────┘
             │                               │
             │ Invoke Model                  │ Logs
             ▼                               ▼
┌──────────────────────────┐    ┌──────────────────────────────┐
│   AMAZON BEDROCK         │    │   CLOUDWATCH LOGS            │
│  ┌────────────────────┐  │    │  ┌────────────────────────┐  │
│  │ Claude 3.5 Sonnet  │  │    │  │ Auditoría y Debug      │  │
│  │ v2 (Inference      │  │    │  │ - Request/Response     │  │
│  │ Profile)           │  │    │  │ - Errores              │  │
│  │                    │  │    │  │ - Métricas             │  │
│  │ Costo-eficiente:   │  │    │  └────────────────────────┘  │
│  │ $3/M input tokens  │  │    └──────────────────────────────┘
│  │ $15/M output       │  │
│  └────────────────────┘  │
└──────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                          GITHUB                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Control de Versiones                                     │  │
│  │  - Repositorio: demos-itera-ai                            │  │
│  │  - Branch: demo-asistente-capacitacion                    │  │
│  │  - Auto-deploy a Amplify en cada push                     │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Flujo de Datos

### 1. Usuario Solicita Trayectoria
```
Usuario → Amplify → Lambda → Bedrock
                              ↓
                         Claude genera
                         trayectoria
                              ↓
Lambda ← Bedrock ← Respuesta JSON
  ↓
CloudWatch (log)
  ↓
Usuario ← Amplify ← Lambda (respuesta)
```

### 2. Generación de Proyectos
```
Usuario → "Ver Proyectos" → Lambda → Bedrock
                                       ↓
                                  Claude genera
                                  3 proyectos
                                       ↓
Lambda ← Bedrock ← Proyectos formateados
  ↓
Frontend renderiza con estilos
```

### 3. Test de Competencias
```
Usuario → "Test" → Lambda → Bedrock
                              ↓
                         Claude genera
                         preguntas + escenario
                              ↓
Lambda ← Bedrock ← Test completo
  ↓
Frontend muestra formulario interactivo
  ↓
Usuario responde
  ↓
Lambda evalúa → Bedrock analiza → Resultado
```

## Componentes Principales

### Frontend (AWS Amplify)
- **Tecnología**: HTML5, CSS3, JavaScript Vanilla
- **Librerías**: jsPDF (PDFs), PDF.js (lectura)
- **Hosting**: AWS Amplify con CDN global
- **CI/CD**: Despliegue automático desde GitHub
- **URL**: https://demo-asistente-capacitacion.d23cgxbjapz4ov.amplifyapp.com

### Backend (AWS Lambda)
- **Runtime**: Node.js 18
- **Configuración**: 512MB RAM, 60s timeout
- **Endpoints**:
  - `/api/get-trajectory` - Trayectorias de capacitación
  - `/api/projects` - Proyectos prácticos
  - `/api/competency-test` - Tests técnicos
  - `/api/verify-answers` - Verificación de respuestas
  - `/api/evaluate-scenario` - Evaluación de escenarios
  - `/api/align-cv` - Alineación de CV
  - `/api/validate-role` - Validación de roles
- **URL**: https://6c2bvlrkwncrto2xx6gljekbsa0ywmtw.lambda-url.us-east-1.on.aws

### IA (Amazon Bedrock)
- **Modelo**: Claude 3.5 Sonnet v2
- **Inference Profile**: us.anthropic.claude-3-5-sonnet-20241022-v2:0
- **Tokens por request**:
  - Trayectorias: 2500 tokens max
  - Proyectos: 2000 tokens max
  - Tests: 2500 tokens max
  - Evaluaciones: 1500 tokens max

### Monitoreo (CloudWatch)
- **Logs**: Todos los requests y respuestas
- **Métricas**: Latencia, errores, invocaciones
- **Retención**: 7 días por defecto

## Seguridad

### IAM Roles y Permisos
```
lambda_basic_execution (Role)
├── AWSLambdaBasicExecutionRole (Policy)
│   └── CloudWatch Logs write
└── AmazonBedrockFullAccess (Policy)
    └── Bedrock InvokeModel
```

### CORS
- Configurado en Lambda Function URL
- Allow Origins: `*`
- Allow Methods: `POST, GET, OPTIONS`
- Allow Headers: `*`

### Sin Autenticación
- Demo pública sin login
- Sin almacenamiento de datos personales
- Rate limiting a nivel de AWS

## Costos Estimados

### Por Usuario (sesión completa)
- Lambda: $0.0002 (5 invocaciones)
- Bedrock Input: $0.0015 (500 tokens)
- Bedrock Output: $0.015 (1000 tokens)
- **Total**: ~$0.02 USD

### Mensual (1000 usuarios activos)
- Lambda: $0.20
- Bedrock: $20
- Amplify: $5
- CloudWatch: $1
- **Total**: ~$26 USD/mes

## Escalabilidad

### Lambda
- Concurrencia: 1000 por defecto
- Auto-scaling automático
- Cold start: ~400ms

### Bedrock
- Sin límite de concurrencia
- Throttling: 10 requests/segundo por defecto
- Latencia: 2-5 segundos promedio

### Amplify
- CDN global con CloudFront
- Cache en edge locations
- Escalado automático

## Monitoreo y Alertas

### Métricas Clave
- Latencia de Lambda (p50, p95, p99)
- Tasa de error de Bedrock
- Costo por invocación
- Requests por minuto

### Logs
- Request/Response completos
- Errores con stack traces
- Tiempos de ejecución
- Tokens consumidos

## Disaster Recovery

### Backup
- Código en GitHub (control de versiones)
- Lambda versionado automáticamente
- Amplify mantiene historial de builds

### Rollback
- Amplify: Rollback a build anterior en 1 click
- Lambda: Cambiar a versión anterior
- GitHub: Revert commits

## Tags de Recursos

Todos los recursos AWS tienen:
```
Project: SkillPath-AI
CreatedBy: JuanMa
Purpose: Demo-ItERA-AI
Environment: Production
```

---

**Desarrollado por JuanMa para ItERA De IA**
