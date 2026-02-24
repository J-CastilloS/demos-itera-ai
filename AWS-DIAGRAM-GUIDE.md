# Guía: Generar Diagramas de Arquitectura AWS con MCP

Esta guía explica cómo usar el servidor MCP de AWS para generar diagramas de arquitectura estilo AWS.

## 📋 Prerrequisitos

1. **Instalar UV** (gestor de paquetes Python):
```bash
# Windows (PowerShell)
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"

# macOS/Linux
curl -LsSf https://astral.sh/uv/install.sh | sh
```

2. **Configurar MCP en Kiro**:
Abre `.kiro/settings/mcp.json` y agrega:

```json
{
  "mcpServers": {
    "aws-diagram": {
      "command": "uvx",
      "args": ["awslabs.aws-diagram-mcp-server@latest"],
      "env": {
        "FASTMCP_LOG_LEVEL": "ERROR"
      },
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

3. **Reiniciar Kiro** para que cargue el servidor MCP

## 🎨 Cómo Generar Diagramas

### Paso 1: Explorar Iconos Disponibles

Primero, descubre qué iconos de AWS están disponibles:

```
Kiro, lista los iconos de AWS disponibles para diagramas
```

O más específico:
```
Kiro, muéstrame los iconos de AWS para servicios de compute
```

### Paso 2: Ver Ejemplos

Pide ejemplos para entender la sintaxis:

```
Kiro, muéstrame ejemplos de diagramas de AWS
```

### Paso 3: Generar tu Diagrama

Describe la arquitectura que quieres visualizar:

```
Kiro, genera un diagrama de arquitectura AWS para SkillPath AI que muestre:
- Usuario accediendo desde navegador
- AWS Amplify para hosting
- Lambda Function URL como backend
- Amazon Bedrock con Claude 3.5 Sonnet
- CloudWatch Logs para monitoreo
```

## 📐 Ejemplos Prácticos

### Ejemplo 1: Arquitectura Serverless Simple

```python
with Diagram("SkillPath AI Architecture", show=False, direction="LR"):
    user = Users("Users")
    
    with Cluster("Frontend"):
        amplify = Amplify("Amplify Hosting")
    
    with Cluster("Backend"):
        lambda_fn = Lambda("Lambda Function")
        bedrock = Bedrock("Claude 3.5 Sonnet")
    
    with Cluster("Monitoring"):
        cloudwatch = Cloudwatch("CloudWatch Logs")
    
    user >> amplify >> lambda_fn >> bedrock
    lambda_fn >> cloudwatch
```

### Ejemplo 2: Arquitectura con Base de Datos

```python
with Diagram("Full Stack App", show=False):
    users = Users("Users")
    
    with Cluster("Application"):
        alb = ELB("Load Balancer")
        api = Lambda("API Lambda")
        
    with Cluster("Data"):
        db = DynamoDB("DynamoDB")
        s3 = S3("S3 Storage")
    
    users >> alb >> api
    api >> db
    api >> s3
```

### Ejemplo 3: Arquitectura Multi-Región

```python
with Diagram("Multi-Region Setup", show=False):
    dns = Route53("Route53")
    
    with Cluster("US East"):
        us_alb = ELB("US ALB")
        us_lambda = Lambda("US Lambda")
        us_db = DynamoDB("US DB")
        
        us_alb >> us_lambda >> us_db
    
    with Cluster("EU West"):
        eu_alb = ELB("EU ALB")
        eu_lambda = Lambda("EU Lambda")
        eu_db = DynamoDB("EU DB")
        
        eu_alb >> eu_lambda >> eu_db
    
    dns >> [us_alb, eu_alb]
```

## 🎯 Comandos Útiles en Kiro

### Listar Proveedores
```
Kiro, lista todos los proveedores de iconos disponibles
```

### Filtrar por Servicio
```
Kiro, muéstrame iconos de AWS para servicios de database
Kiro, muéstrame iconos de AWS para servicios de network
Kiro, muéstrame iconos de AWS para servicios de analytics
```

### Generar Diagrama Específico
```
Kiro, genera un diagrama AWS que muestre:
- API Gateway
- Lambda functions
- DynamoDB
- S3 bucket
- CloudFront distribution
```

## 📊 Categorías de Servicios AWS

- **Compute**: EC2, Lambda, ECS, EKS, Fargate
- **Storage**: S3, EBS, EFS, Glacier
- **Database**: RDS, DynamoDB, Aurora, ElastiCache
- **Network**: VPC, CloudFront, Route53, ELB, API Gateway
- **Security**: IAM, Cognito, WAF, Shield
- **Analytics**: Athena, EMR, Kinesis, Glue
- **AI/ML**: Bedrock, SageMaker, Rekognition
- **Developer Tools**: CodePipeline, CodeBuild, CodeDeploy
- **Management**: CloudWatch, CloudFormation, Systems Manager

## 💡 Tips y Mejores Prácticas

1. **Dirección del Flujo**: Usa `direction="LR"` (izquierda a derecha) o `direction="TB"` (arriba a abajo)

2. **Agrupación con Clusters**: Agrupa servicios relacionados para mejor organización

3. **Nombres Descriptivos**: Usa nombres claros que expliquen la función de cada componente

4. **Flujo de Datos**: Usa `>>` para mostrar el flujo de datos entre servicios

5. **Colores Personalizados**: Puedes usar `Edge(color="red")` para resaltar conexiones importantes

## 🔧 Solución de Problemas

### El servidor MCP no se conecta
```bash
# Verificar que UV está instalado
uv --version

# Reinstalar el servidor
uvx awslabs.aws-diagram-mcp-server@latest
```

### Los iconos no aparecen
- Asegúrate de usar los nombres exactos de los iconos
- Usa el comando de listar iconos para verificar nombres correctos

### El diagrama no se genera
- Verifica que el código Python no tenga errores de sintaxis
- Asegúrate de incluir `show=False` en el Diagram
- Revisa que todos los imports estén correctos

## 📚 Recursos Adicionales

- [Documentación oficial de diagrams](https://diagrams.mingrammer.com/)
- [Repositorio de AWS Diagram MCP](https://github.com/awslabs/aws-diagram-mcp-server)
- [Ejemplos de diagramas AWS](https://diagrams.mingrammer.com/docs/getting-started/examples)

## 🎓 Ejercicio Práctico

Intenta generar un diagrama para la arquitectura de SkillPath AI:

```
Kiro, genera un diagrama de arquitectura AWS profesional para SkillPath AI que incluya:

1. Usuario final accediendo desde navegador web
2. AWS Amplify para hosting del frontend
3. Lambda Function URL como API backend
4. Amazon Bedrock con Claude 3.5 Sonnet para IA
5. CloudWatch Logs para monitoreo
6. IAM para permisos

Usa clusters para agrupar componentes relacionados y muestra el flujo de datos claramente.
```

---

**Creado por JuanMa para ItERA De IA**
