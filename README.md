# Sandbox QuickSuite Embedded for Web Applications

![Visión general de la solución](docs/Arquitectura%20QuickSuite%20embedded%20solution%20overview.png)

## Resumen

Sandbox de demostración que implementa el flujo completo de embedding de dashboards de Amazon QuickSight en una aplicación web. El objetivo es validar la arquitectura de integración descrita en el documento APN Innovation Sandbox: datos analíticos en Amazon Redshift Serverless consultados por QuickSight y expuestos mediante URL firmada (registered user) en un front estático desplegado en Amplify.

La arquitectura separa completamente el frontend del backend. El front es un sitio estático sin dependencias de runtime (apto para Amplify Hosting). El backend es una función Lambda detrás de API Gateway HTTP que genera la URL de embedding con firma AWS SigV4. La comunicación entre capas se limita a un único endpoint REST.

El front aplica una estrategia de **precarga**: la embed URL se solicita al backend en cuanto carga la página, de forma transparente en background. Así cuando el usuario hace click en "Cargar dashboard", la URL ya está disponible o a punto de estarlo, eliminando la latencia del cold start de Lambda.

![Diagrama de arquitectura](docs/Arquitectura%20QuickSuite%20embeded%20for%20web%20applications.png)

**Cuenta AWS:** `963753594188`  
**Region:** `us-east-1`  
**URL de producción:** `https://demo-sandbox-quicksuite-embedded.d24m36ynjrarn0.amplifyapp.com`

---

## Estructura del proyecto

```
.
├── docs/                          Documentacion de referencia y diagramas
├── infra/                         Infraestructura como codigo (AWS CDK, Node.js)
│   ├── bin/app.js                 Entry point del app CDK
│   ├── lib/redshift-stack.js      Stack unico: Redshift, Lambda, API Gateway, Amplify
│   ├── scripts/
│   │   ├── deploy.sh              Script de despliegue completo (empaqueta Lambda + cfn deploy)
│   │   ├── load_data.mjs          Carga datos de prueba en Redshift via Data API
│   │   ├── validate_data.mjs      Validacion de consistencia de datos
│   │   ├── verify_data.mjs        Consultas de verificacion post-carga
│   │   └── create_dashboard.mjs   Creacion de data source, dataset y dashboard en QuickSight
│   └── cdk.json
├── src/
│   ├── back/                      Lambda handler (Node.js ESM)
│   │   ├── handler.mjs            Entry point del Lambda (GenerateEmbedUrlForRegisteredUser)
│   │   └── local.mjs              Wrapper Express para desarrollo local (puerto 3001)
│   └── front/                     Frontend estatico (sin runtime Node en produccion)
│       └── public/
│           ├── index.html
│           ├── app.js             Fetch al backend + precarga + embedding via QuickSight SDK v2
│           ├── env.js             Configuracion de API_BASE_URL por entorno
│           ├── styles.css
│           └── favicon.ico
└── README.md
```

---

## Componentes principales

### Redshift Serverless

Base de datos analitica serverless que almacena los datos de prueba.

| Atributo         | Valor                                                                                                         |
|------------------|---------------------------------------------------------------------------------------------------------------|
| Namespace        | `sandbox-quicksuite-embedded-namespace`                                                                       |
| Workgroup        | `sandbox-quicksuite-embedded-workgroup`                                                                       |
| Base de datos    | `quicksuite`                                                                                                  |
| Usuario admin    | `quicksuite_admin`                                                                                            |
| Endpoint         | `sandbox-quicksuite-embedded-workgroup.963753594188.us-east-1.redshift-serverless.amazonaws.com:5439`        |
| Capacidad base   | 8 RPU                                                                                                         |
| Acceso publico   | Habilitado (requerido para QuickSight sin VPC connection)                                                     |
| Rol IAM          | `sandbox-quicksuite-embedded-redshift-role`                                                                   |
| Secret ARN       | `arn:aws:secretsmanager:us-east-1:963753594188:secret:sandbox-quicksuite-embedded-redshift-admin-UOu2xF`     |
| Security group   | `sg-08331e3a4426f1d5a` — ingress TCP 5439 desde `52.23.63.224/27` (QuickSight us-east-1)                    |
| VPC              | `vpc-01252bbad853408c4` (`sandbox-quicksuite-embedded-vpc`, 3 AZs, subredes publicas, sin NAT)               |

Tabla de datos de prueba: `sandbox_sales`
- 10.000 filas, cobertura 2024-01-01 a 2025-12-30
- Columnas: `order_id`, `order_date`, `order_year`, `order_month`, `month_name`, `region`, `category`, `product`, `segment`, `quantity`, `unit_price`, `discount`, `sales_amount`, `profit`
- Integridad verificada: `sales_amount = quantity * unit_price * (1 - discount)` sin excepciones (0 filas inconsistentes)
- Dimensiones: 5 regiones, 3 categorias, 3 segmentos, 27 productos

### Amazon QuickSight

Dashboard embebido sobre los datos de Redshift Serverless. Edicion Enterprise, region `us-east-1`.

| Atributo           | Valor                                                                                      |
|--------------------|--------------------------------------------------------------------------------------------|
| Cuenta QS          | `pruebas-itera-for-demo`                                                                   |
| Edicion            | ENTERPRISE                                                                                 |
| Data source ID     | `sandbox-quicksuite-redshift-source`                                                       |
| Dataset ID         | `sandbox-quicksuite-sales-dataset` (DIRECT_QUERY sobre `sandbox_sales`)                   |
| Dashboard ID       | `sandbox-quicksuite-sales-dashboard`                                                       |
| Dashboard URL      | `https://us-east-1.quicksight.aws.amazon.com/sn/dashboards/sandbox-quicksuite-sales-dashboard` |
| Flujo de embedding | `GenerateEmbedUrlForRegisteredUser`, sesion de 60 minutos                                  |
| Usuario autorizado | `arn:aws:quicksight:us-east-1:963753594188:user/default/SoporteItera/juan.castillo@iteraprocess.com` |
| Dominios permitidos (Domains and Embedding) | `https://demo-sandbox-quicksuite-embedded.d24m36ynjrarn0.amplifyapp.com`, `https://main.d24m36ynjrarn0.amplifyapp.com`, `http://localhost:3001` |

> **Nota:** Los dominios deben estar registrados tanto en la sección **Domains and Embedding** de la consola de QuickSight (Manage QuickSight) como en la variable de entorno `QS_ALLOWED_DOMAINS` de la Lambda. Ambas configuraciones son necesarias — QuickSight usa la whitelist de la cuenta para generar el header `frame-ancestors` del iframe.

El dashboard contiene 6 visualizaciones: 2 KPIs (Total Sales, Total Profit), line chart mensual de ventas y profit, bar chart horizontal por region, donut chart por categoria y stacked bar por segmento y categoria.

El embedding anonimo (`GenerateEmbedUrlForAnonymousUser`) no esta disponible en esta cuenta por ausencia del plan Capacity Pricing. Se utiliza exclusivamente el flujo de registered user.

### Lambda — Embed URL Handler

Funcion que genera la URL firmada de QuickSight y la devuelve al front.

| Atributo         | Valor                                                                                      |
|------------------|--------------------------------------------------------------------------------------------|
| Nombre           | `sandbox-quicksuite-embedded-embed-url-lambda`                                             |
| ARN              | `arn:aws:lambda:us-east-1:963753594188:function:sandbox-quicksuite-embedded-embed-url-lambda` |
| Runtime          | Node.js 20.x (ESM)                                                                         |
| Handler          | `handler.handler`                                                                          |
| Timeout          | 30 segundos                                                                                |
| Memoria          | 256 MB                                                                                     |
| Rol IAM          | `sandbox-quicksuite-embedded-embed-lambda-role`                                            |
| Bucket de assets | `sandbox-quicksuite-embedded-lambda-assets-963753594188`                                   |

Variables de entorno:

| Variable             | Valor                                                                                           |
|----------------------|-------------------------------------------------------------------------------------------------|
| `QS_ACCOUNT_ID`      | `963753594188`                                                                                  |
| `QS_REGION`          | `us-east-1`                                                                                     |
| `QS_DASHBOARD_ID`    | `sandbox-quicksuite-sales-dashboard`                                                            |
| `QS_USER_ARN`        | `arn:aws:quicksight:us-east-1:963753594188:user/default/SoporteItera/juan.castillo@iteraprocess.com` |
| `QS_ALLOWED_DOMAINS` | `https://demo-sandbox-quicksuite-embedded.d24m36ynjrarn0.amplifyapp.com,https://main.d24m36ynjrarn0.amplifyapp.com,http://localhost:3001` |

### API Gateway HTTP API

Expone el endpoint `/embed-url` con CORS habilitado.

| Atributo     | Valor                                                                    |
|--------------|--------------------------------------------------------------------------|
| Nombre       | `sandbox-quicksuite-embedded-embed-url-api`                              |
| Tipo         | HTTP API (API Gateway v2)                                                |
| Endpoint     | `https://wjnpf8t9td.execute-api.us-east-1.amazonaws.com`                |
| Ruta         | `GET /embed-url`                                                         |
| URL completa | `https://wjnpf8t9td.execute-api.us-east-1.amazonaws.com/embed-url`      |
| Stage        | `$default`                                                               |
| CORS origins | `*`                                                                      |

### Amplify Hosting

Frontend estatico desplegado en Amplify Hosting. No requiere runtime Node.js.

| Atributo            | Valor                                                                              |
|---------------------|------------------------------------------------------------------------------------|
| Nombre              | `sandbox-quicksuite-embedded-webapp`                                               |
| App ID              | `d24m36ynjrarn0`                                                                   |
| URL de produccion   | `https://demo-sandbox-quicksuite-embedded.d24m36ynjrarn0.amplifyapp.com`           |
| Branch              | `main` (PRODUCTION)                                                                |
| Variable de entorno | `API_BASE_URL` = `https://wjnpf8t9td.execute-api.us-east-1.amazonaws.com`         |

El build command de Amplify inyecta la URL del backend en `env.js` en tiempo de build:

```bash
echo "window.ENV={API_BASE_URL:'$API_BASE_URL'};" > public/env.js
```

### Infraestructura como codigo (CDK)

Stack CloudFormation gestionado con AWS CDK (Node.js). El despliegue no depende del bootstrap CDK: el template se sintetiza con CDK y se despliega via `aws cloudformation deploy`.

| Atributo         | Valor                                                    |
|------------------|----------------------------------------------------------|
| Stack name       | `sandbox-quicksuite-embedded-redshift-stack`             |
| Region           | `us-east-1`                                              |
| CDK app          | `infra/bin/app.js`                                       |
| Stack definition | `infra/lib/redshift-stack.js`                            |

Para redesplegar tras cambios:

```bash
bash infra/scripts/deploy.sh
```

El script empaqueta el Lambda en un zip, lo sube al bucket de assets, sintetiza el template y ejecuta `cloudformation deploy`.

---

## Configuracion de dominios en QuickSight

La integracion de embedding requiere configurar los dominios permitidos en **dos lugares**:

1. **Lambda — variable `QS_ALLOWED_DOMAINS`**: lista de dominios separados por coma que se pasa a `GenerateEmbedUrlForRegisteredUserCommand`. QuickSight usa esta lista para construir el header CSP `frame-ancestors` de la embed URL generada.

2. **QuickSight Console — Domains and Embedding**: whitelist de dominios a nivel de cuenta. Se configura en QuickSight → icono de usuario → Manage QuickSight → Domains and Embedding.

Ambas listas deben contener los mismos dominios. Si falta alguno en cualquiera de los dos lugares, el browser bloqueara el iframe con un error de CSP.

Para agregar un nuevo dominio (por ejemplo al cambiar el App ID de Amplify):

```bash
# 1. Actualizar la Lambda
aws lambda update-function-configuration \
  --region us-east-1 \
  --cli-input-json '{
    "FunctionName": "sandbox-quicksuite-embedded-embed-url-lambda",
    "Environment": {
      "Variables": {
        "QS_ACCOUNT_ID": "963753594188",
        "QS_REGION": "us-east-1",
        "QS_DASHBOARD_ID": "sandbox-quicksuite-sales-dashboard",
        "QS_USER_ARN": "arn:aws:quicksight:us-east-1:963753594188:user/default/SoporteItera/juan.castillo@iteraprocess.com",
        "QS_ALLOWED_DOMAINS": "https://nuevo-dominio.amplifyapp.com,http://localhost:3001"
      }
    }
  }'

# 2. Agregar el dominio en QuickSight Console:
#    Manage QuickSight → Domains and Embedding → Add domain
```

---

## Tags aplicados a todos los recursos

| Tag           | Valor                                                      |
|---------------|------------------------------------------------------------|
| `proyecto`    | `Sandbox QuickSuite Embedded for Web Applications`         |
| `cliente`     | `AWS/Itera`                                                |
| `arquitecto`  | `Juan Castillo`                                            |
| `PM`          | `Xiomara Valencia`                                         |
| `Aprobador`   | `Daniela Guevara`                                          |

---

## Soporte

**Cuenta AWS:** `963753594188` — `pruebas-itera-for-demo`  
**Responsable:** juan.castillo@iteraprocess.com  
**Organizacion:** Itera Process

Para revisar los outputs del stack:

```bash
aws cloudformation describe-stacks \
  --stack-name sandbox-quicksuite-embedded-redshift-stack \
  --region us-east-1 \
  --query 'Stacks[0].Outputs[].{Key:OutputKey,Value:OutputValue}' \
  --output table
```

Para recuperar credenciales de Redshift:

```bash
aws secretsmanager get-secret-value \
  --secret-id sandbox-quicksuite-embedded-redshift-admin \
  --region us-east-1 \
  --query 'SecretString' \
  --output text
```
