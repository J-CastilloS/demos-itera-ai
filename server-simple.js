require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Crear directorios si no existen
if (!fs.existsSync('./docs')) fs.mkdirSync('./docs');

// Almacenamiento en memoria (temporal)
const memoryDB = {
  users: [],
  trainingPaths: [],
  chatHistory: []
};

// Cliente AWS Bedrock
const bedrockClient = new BedrockRuntimeClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

// Función para llamar a Claude via Bedrock
async function callClaude(prompt, maxTokens = 4000) {
  try {
    console.log(`[Claude] Llamando con ${maxTokens} tokens...`);
    
    const payload = {
      anthropic_version: "bedrock-2023-05-31",
      max_tokens: maxTokens,
      messages: [{
        role: "user",
        content: prompt
      }]
    };

    const command = new InvokeModelCommand({
      modelId: "us.anthropic.claude-3-5-sonnet-20241022-v2:0",
      contentType: "application/json",
      accept: "application/json",
      body: JSON.stringify(payload)
    });

    const response = await bedrockClient.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const result = responseBody.content[0].text;
    
    console.log(`[Claude] Respuesta recibida, longitud: ${result ? result.length : 0} caracteres`);
    
    return result;
  } catch (error) {
    console.error('[Claude] Error calling Bedrock:', error.message);
    console.error('[Claude] Error completo:', error);
    return null;
  }
}

// Base de datos de trayectorias (mock)
const trajectories = {
  'Data Engineer': `TRAYECTORIA DE CAPACITACION: DATA ENGINEER
Duracion: 16 semanas | Nivel: Intermedio a Avanzado

========================================
MODULO 1: FUNDAMENTOS (4 semanas)
========================================

PYTHON PARA DATA ENGINEERING
Competencias:
• Estructuras de datos avanzadas: listas, diccionarios, sets, tuplas y sus metodos
• Programacion orientada a objetos: clases, herencia, polimorfismo aplicado a pipelines
• Manejo de excepciones y logging para debugging efectivo
• Librerias esenciales: Pandas para manipulacion, NumPy para calculos, Requests para APIs
• Comprension de listas y generadores para optimizacion de memoria
• Decoradores y context managers para codigo reutilizable
Como aprenderlo: Curso "Python for Data Engineering" en DataCamp + proyecto ETL basico

SQL AVANZADO
Competencias:
• Queries complejas: JOINs multiples, subqueries correlacionadas, UNION/INTERSECT
• Window functions: ROW_NUMBER, RANK, LAG/LEAD para analisis temporal
• CTEs (Common Table Expressions) para queries legibles y mantenibles
• Optimizacion: analisis de execution plans, indices, partitioning
• Stored procedures y triggers para automatizacion
• Transacciones y manejo de concurrencia
Como aprenderlo: "SQL for Data Analysis" en Mode Analytics + ejercicios LeetCode SQL

LINUX Y LINEA DE COMANDOS
Competencias:
• Navegacion y manipulacion: grep, awk, sed para procesamiento de texto
• Gestion de procesos: ps, top, kill, systemd para monitoreo
• Permisos y ownership: chmod, chown, usuarios y grupos
• Shell scripting: loops, conditionals, funciones para automatizacion
• Cron jobs y scheduling para tareas periodicas
• SSH y transferencia de archivos: scp, rsync
Como aprenderlo: "Linux Command Line Basics" en Udemy + practica diaria

GIT Y CONTROL DE VERSIONES
Competencias:
• Branching strategies: Git Flow, trunk-based development
• Resolucion de conflictos y merge strategies
• Git hooks para automatizacion de validaciones
• Colaboracion: pull requests, code reviews, pair programming
• Git internals: objects, refs, HEAD para troubleshooting
• Rebase vs merge: cuando usar cada uno
Como aprenderlo: "Git & GitHub Masterclass" + contribuir a proyectos open source

========================================
MODULO 2: PROCESAMIENTO DE DATOS (6 semanas)
========================================

APACHE SPARK Y PYSPARK
Competencias:
• Arquitectura distribuida: driver, executors, cluster managers
• RDDs vs DataFrames vs Datasets: cuando usar cada uno
• Transformaciones lazy: map, filter, groupBy, join
• Acciones que ejecutan: collect, count, save
• Particionamiento y repartitioning para optimizacion
• Caching y persistence strategies
• Broadcast variables y accumulators
Como aprenderlo: "Spark and Python for Big Data" + proyecto de procesamiento de logs

ETL/ELT PIPELINES
Competencias:
• Diseno de arquitecturas: medallion (bronze, silver, gold)
• Data quality: validaciones, profiling, anomaly detection
• Incremental vs full loads: estrategias y trade-offs
• Error handling: retry logic, dead letter queues
• Idempotencia: garantizar mismos resultados en re-ejecuciones
• Monitoring y alerting para pipelines
Como aprenderlo: "Building ETL Pipelines" en Pluralsight + implementar pipeline real

APACHE AIRFLOW
Competencias:
• DAGs: definicion, dependencies, scheduling
• Operators: BashOperator, PythonOperator, custom operators
• Sensors para esperar condiciones
• XComs para comunicacion entre tasks
• Monitoring: UI, logs, alertas
• Best practices: idempotencia, atomicidad
Como aprenderlo: "Apache Airflow: The Hands-On Guide" + crear 3 DAGs complejos

DATA WAREHOUSING
Competencias:
• Modelado dimensional: star schema, snowflake schema
• Slowly Changing Dimensions (SCD): tipos 1, 2, 3
• Fact tables y dimension tables: diseno y normalizacion
• Partitioning y clustering strategies
• Query optimization: materialized views, indexes
• Snowflake: virtual warehouses, time travel, cloning
• Redshift: distribution styles, sort keys
Como aprenderlo: "Data Warehouse Fundamentals" + disenar DWH completo

========================================
MODULO 3: CLOUD & DEVOPS (4 semanas)
========================================

AWS SERVICES
Competencias:
• S3: buckets, lifecycle policies, versioning, encryption
• Lambda: serverless functions, triggers, layers
• Glue: crawlers, jobs, data catalog, ETL scripts
• EMR: clusters, Spark on EMR, cost optimization
• Athena: SQL queries on S3, partitioning
• IAM: roles, policies, least privilege
Como aprenderlo: "AWS Certified Data Analytics" + labs practicos

DOCKER Y KUBERNETES
Competencias:
• Containerizacion: Dockerfile, multi-stage builds
• Docker Compose para entornos locales
• Kubernetes: pods, deployments, services, configmaps
• Helm charts para despliegues
• Networking y volumes
• Resource limits y auto-scaling
Como aprenderlo: "Docker & Kubernetes: The Complete Guide" + dockerizar pipeline

CI/CD PARA DATA PIPELINES
Competencias:
• GitHub Actions: workflows, triggers, secrets
• Testing: unit tests, integration tests, data quality tests
• Deployment strategies: blue-green, canary
• Rollback mechanisms
• Automated validation y smoke tests
Como aprenderlo: "CI/CD for Data Engineering" + implementar pipeline completo

INFRASTRUCTURE AS CODE
Competencias:
• Terraform: modules, state management, workspaces
• Variables y outputs para reutilizacion
• Remote backends: S3, Terraform Cloud
• Best practices: DRY, modularizacion
• Security: secrets management, encryption
Como aprenderlo: "Terraform for Beginners" + provisionar infraestructura AWS

========================================
MODULO 4: PROYECTO FINAL (2 semanas)
========================================

PROYECTO END-TO-END
• Pipeline completo con datos reales
• Ingestion desde multiples fuentes
• Transformaciones y validaciones
• Carga a data warehouse
• Monitoring y alerting
• Documentacion tecnica completa
• Presentacion de arquitectura`,

  'Full Stack Developer': `TRAYECTORIA DE CAPACITACION: FULL STACK DEVELOPER
Duracion: 18 semanas | Nivel: Principiante a Intermedio

========================================
MODULO 1: FRONTEND FUNDAMENTALS (6 semanas)
========================================

HTML5 & CSS3 MODERNO
Competencias:
• Semantic HTML: header, nav, main, article, section, aside
• Accesibilidad: ARIA labels, roles, keyboard navigation
• CSS Grid: grid-template, areas, auto-fit/auto-fill
• Flexbox: justify-content, align-items, flex-grow/shrink
• Animaciones y transiciones: keyframes, transforms
• Responsive design: media queries, mobile-first approach
• CSS Variables para theming
Como aprenderlo: "HTML & CSS Masterclass" + clonar 3 sitios web profesionales

JAVASCRIPT ES6+
Competencias:
• Arrow functions y lexical this
• Destructuring de objetos y arrays
• Spread/rest operators
• Promises, async/await para operaciones asincronas
• Closures y scope: entender contextos de ejecucion
• Modules ES6: import/export
• Array methods: map, filter, reduce, find
• Event loop y call stack
Como aprenderlo: "JavaScript: The Complete Guide" + 30 Day Vanilla JS Challenge

REACT.JS & ECOSYSTEM
Competencias:
• Components: functional vs class components
• Props y prop drilling
• State management con useState
• Effects con useEffect: dependencies, cleanup
• Context API para estado global
• Custom hooks para logica reutilizable
• React Router: routing, nested routes, protected routes
• Performance: memo, useMemo, useCallback
Como aprenderlo: "React - The Complete Guide" + construir 5 apps

STATE MANAGEMENT
Competencias:
• Context API: Provider, Consumer, useContext
• Redux Toolkit: slices, reducers, actions
• Redux Thunk para async actions
• Selectors para derived state
• Normalizacion de estado
• DevTools para debugging
Como aprenderlo: Redux Toolkit Tutorial + implementar en proyecto real

========================================
MODULO 2: BACKEND DEVELOPMENT (6 semanas)
========================================

NODE.JS & EXPRESS
Competencias:
• Event loop: entender asynchronous programming
• Middleware: request/response cycle
• Routing: parametros, query strings, route handlers
• Error handling: try/catch, error middleware
• Logging: Winston, Morgan para debugging
• File uploads: Multer, streaming
• Environment variables con dotenv
Como aprenderlo: "Node.js Developer Course" + API REST completa

APIS RESTFUL & GRAPHQL
Competencias:
• REST principles: recursos, verbos HTTP, status codes
• API versioning: URL vs header
• Documentation: Swagger/OpenAPI
• GraphQL schemas: types, queries, mutations
• Resolvers y data loaders
• Apollo Server setup
• Error handling en GraphQL
Como aprenderlo: "REST API Design Best Practices" + GraphQL Bootcamp

AUTENTICACION & SEGURIDAD
Competencias:
• JWT: access tokens, refresh tokens
• OAuth 2.0: authorization code flow
• Social login: Google, Facebook, GitHub
• Password hashing: bcrypt, argon2
• CORS: configuracion y troubleshooting
• CSRF protection
• XSS prevention: sanitizacion de inputs
• Rate limiting para prevenir abuse
Como aprenderlo: "Web Security & Authentication" + implementar auth completo

BASES DE DATOS
Competencias:
• PostgreSQL: queries, indexes, transactions, ACID
• MongoDB: schemas, aggregation pipeline, indexes
• ORMs: Prisma, Sequelize, Mongoose
• Database design: normalizacion, relaciones
• Migrations y seeding
• Connection pooling
• Query optimization
Como aprenderlo: "Complete SQL + MongoDB Bootcamp" + disenar 2 schemas

========================================
MODULO 3: DEVOPS & DEPLOYMENT (3 semanas)
========================================

GIT & CI/CD
Competencias:
• Git workflows: feature branches, PR reviews
• GitHub Actions: workflows, jobs, steps
• Automated testing en CI
• Continuous deployment pipelines
• Semantic versioning
• Changelog generation
Como aprenderlo: "Git & GitHub Actions Masterclass" + configurar CI/CD

DOCKER & CONTAINERIZACION
Competencias:
• Dockerfile: FROM, RUN, COPY, CMD
• Multi-stage builds para optimizacion
• Docker Compose: services, networks, volumes
• Container networking
• Docker best practices: layers, caching
Como aprenderlo: "Docker Mastery" + dockerizar app full stack

CLOUD DEPLOYMENT
Competencias:
• AWS: EC2, S3, RDS, Lambda
• Vercel: deployment, environment variables
• Environment configuration
• Secrets management
• Monitoring: CloudWatch, logs
• Auto-scaling y load balancing
Como aprenderlo: "AWS for Developers" + desplegar 3 proyectos

========================================
MODULO 4: PROYECTO FULL STACK (3 semanas)
========================================

PROYECTO COMPLETO
• E-commerce o SaaS application
• Frontend con React y state management
• Backend con Node.js y base de datos
• Autenticacion completa
• Testing: Jest, React Testing Library, Cypress
• Performance optimization
• Deployment en cloud
• Portfolio profesional en GitHub`,

  'Cloud Architect': `TRAYECTORIA DE CAPACITACION: CLOUD ARCHITECT
Duracion: 18 semanas | Nivel: Intermedio a Avanzado

========================================
MODULO 1: FUNDAMENTOS DE CLOUD (5 semanas)
========================================

AWS CORE SERVICES
Competencias:
• EC2: instancias, AMIs, security groups, load balancers
• S3: buckets, versioning, lifecycle policies, encryption
• VPC: subnets, routing tables, NAT gateways, VPN
• IAM: usuarios, roles, policies, least privilege
• CloudWatch: metricas, logs, alarmas, dashboards
• Route 53: DNS, health checks, routing policies
Como aprenderlo: "AWS Solutions Architect Associate" + labs practicos

NETWORKING Y SEGURIDAD
Competencias:
• Arquitecturas de red: public/private subnets, bastion hosts
• Security groups vs NACLs: diferencias y casos de uso
• VPN y Direct Connect: conectividad hibrida
• WAF y Shield: proteccion contra ataques
• Encryption: en transito y en reposo
• Compliance: HIPAA, PCI-DSS, SOC 2
Como aprenderlo: "AWS Security Fundamentals" + implementar VPC completa

COMPUTE Y STORAGE
Competencias:
• EC2: tipos de instancias, auto-scaling, spot instances
• Lambda: serverless, triggers, layers, cold starts
• ECS y EKS: containers orchestration
• EBS vs EFS vs S3: cuando usar cada uno
• Glacier: archival y retrieval strategies
• Storage Gateway: integracion on-premise
Como aprenderlo: "AWS Compute Services Deep Dive" + comparar opciones

========================================
MODULO 2: ARQUITECTURAS AVANZADAS (6 semanas)
========================================

HIGH AVAILABILITY Y FAULT TOLERANCE
Competencias:
• Multi-AZ deployments: RDS, ElastiCache, ELB
• Multi-Region architectures: replicacion, failover
• Disaster recovery: backup, restore, RTO/RPO
• Load balancing: ALB, NLB, CLB, sticky sessions
• Auto-scaling: policies, metrics, cooldown periods
• Health checks y monitoring
Como aprenderlo: "Designing Resilient Architectures" + implementar HA

MICROSERVICES Y CONTAINERS
Competencias:
• ECS: task definitions, services, clusters
• EKS: Kubernetes en AWS, pods, deployments
• Fargate: serverless containers
• Service mesh: App Mesh, Istio
• API Gateway: REST, WebSocket, throttling
• EventBridge: event-driven architectures
Como aprenderlo: "Microservices on AWS" + migrar monolito

DATABASES Y DATA SERVICES
Competencias:
• RDS: Multi-AZ, read replicas, backups
• DynamoDB: partition keys, GSI, LSI, streams
• Aurora: serverless, global databases
• Redshift: data warehousing, columnar storage
• ElastiCache: Redis vs Memcached
• Database migration: DMS, strategies
Como aprenderlo: "AWS Database Services" + disenar arquitectura de datos

========================================
MODULO 3: DEVOPS Y AUTOMATION (4 semanas)
========================================

INFRASTRUCTURE AS CODE
Competencias:
• CloudFormation: templates, stacks, nested stacks
• Terraform: providers, modules, state management
• CDK: programmatic infrastructure
• Best practices: modularizacion, versionado
• Testing: validation, drift detection
• CI/CD para infraestructura
Como aprenderlo: "Infrastructure as Code Mastery" + automatizar todo

CI/CD PIPELINES
Competencias:
• CodePipeline: stages, actions, approvals
• CodeBuild: buildspec, artifacts, caching
• CodeDeploy: deployment strategies, rollbacks
• GitHub Actions: workflows para AWS
• Blue-green y canary deployments
• Automated testing en pipeline
Como aprenderlo: "AWS DevOps Engineer" + implementar pipeline completo

MONITORING Y OBSERVABILITY
Competencias:
• CloudWatch: custom metrics, logs insights, dashboards
• X-Ray: distributed tracing, service maps
• CloudTrail: audit logs, compliance
• Config: resource inventory, compliance rules
• Systems Manager: patch management, automation
• Third-party: Datadog, New Relic, Splunk
Como aprenderlo: "AWS Monitoring Best Practices" + implementar observability

========================================
MODULO 4: PROYECTO FINAL (3 semanas)
========================================

ARQUITECTURA ENTERPRISE
• Disenar arquitectura multi-region altamente disponible
• Implementar disaster recovery automatico
• Configurar monitoring y alerting completo
• Documentar arquitectura y runbooks
• Presentar a stakeholders`,

  'DevOps Engineer': `TRAYECTORIA DE CAPACITACION: DEVOPS ENGINEER
Duracion: 20 semanas | Nivel: Intermedio a Avanzado

========================================
MODULO 1: FUNDAMENTOS (5 semanas)
========================================

LINUX Y SCRIPTING
Competencias:
• Administracion de sistemas: usuarios, permisos, procesos
• Shell scripting: bash, loops, conditionals, functions
• Networking: TCP/IP, DNS, HTTP, SSH
• Package management: apt, yum, systemd
• Log management: journalctl, syslog
• Performance tuning: CPU, memoria, disco
Como aprenderlo: "Linux System Administration" + practica diaria

GIT Y CONTROL DE VERSIONES
Competencias:
• Git workflows: GitFlow, trunk-based development
• Branching strategies: feature, release, hotfix
• Merge vs rebase: cuando usar cada uno
• Git hooks: pre-commit, pre-push
• Code review: pull requests, best practices
• Monorepos vs multirepos
Como aprenderlo: "Advanced Git" + contribuir a open source

PYTHON PARA DEVOPS
Competencias:
• Scripting: automatizacion de tareas
• APIs: requests, REST clients
• File handling: JSON, YAML, CSV
• Error handling y logging
• Testing: pytest, mocking
• CLI tools: argparse, click
Como aprenderlo: "Python for DevOps" + automatizar workflows

========================================
MODULO 2: CONTAINERS Y ORCHESTRATION (6 semanas)
========================================

DOCKER
Competencias:
• Dockerfile: multi-stage builds, best practices
• Images: layers, caching, optimization
• Networking: bridge, host, overlay
• Volumes: bind mounts, named volumes
• Docker Compose: multi-container apps
• Security: scanning, least privilege
Como aprenderlo: "Docker Deep Dive" + containerizar 10 apps

KUBERNETES
Competencias:
• Architecture: control plane, nodes, pods
• Workloads: deployments, statefulsets, daemonsets
• Services: ClusterIP, NodePort, LoadBalancer
• ConfigMaps y Secrets: configuration management
• Ingress: routing, TLS termination
• Helm: package management, charts
Como aprenderlo: "Kubernetes Administrator" + certificacion CKA

KUBERNETES AVANZADO
Competencias:
• Operators: custom resources, controllers
• Service mesh: Istio, Linkerd
• Monitoring: Prometheus, Grafana
• Logging: ELK, Loki
• Security: RBAC, network policies, pod security
• Auto-scaling: HPA, VPA, cluster autoscaler
Como aprenderlo: "Kubernetes Advanced" + implementar production cluster

========================================
MODULO 3: CI/CD Y AUTOMATION (5 semanas)
========================================

CI/CD PIPELINES
Competencias:
• Jenkins: pipelines, agents, plugins
• GitLab CI: runners, stages, artifacts
• GitHub Actions: workflows, matrix builds
• Pipeline as code: Jenkinsfile, .gitlab-ci.yml
• Testing: unit, integration, e2e
• Security scanning: SAST, DAST, dependency check
Como aprenderlo: "CI/CD Mastery" + implementar 5 pipelines

INFRASTRUCTURE AS CODE
Competencias:
• Terraform: providers, modules, workspaces
• Ansible: playbooks, roles, inventory
• CloudFormation: templates, stacks
• Pulumi: programmatic infrastructure
• Testing: Terratest, Kitchen
• State management: remote backends, locking
Como aprenderlo: "IaC Best Practices" + automatizar infraestructura

CONFIGURATION MANAGEMENT
Competencias:
• Ansible: automation, idempotency
• Chef: cookbooks, recipes
• Puppet: manifests, modules
• SaltStack: states, pillars
• Comparison: cuando usar cada herramienta
Como aprenderlo: "Configuration Management" + elegir herramienta

========================================
MODULO 4: MONITORING Y CLOUD (4 semanas)
========================================

OBSERVABILITY
Competencias:
• Prometheus: metrics, PromQL, alerting
• Grafana: dashboards, visualizations
• ELK Stack: Elasticsearch, Logstash, Kibana
• Jaeger: distributed tracing
• APM: New Relic, Datadog, Dynatrace
• SLIs, SLOs, SLAs: reliability engineering
Como aprenderlo: "Observability Engineering" + implementar stack completo

CLOUD PLATFORMS
Competencias:
• AWS: EC2, S3, RDS, Lambda, ECS, EKS
• Azure: VMs, Storage, AKS, Functions
• GCP: Compute Engine, GKE, Cloud Functions
• Multi-cloud: strategies, trade-offs
• Cost optimization: tagging, rightsizing
• Security: IAM, encryption, compliance
Como aprenderlo: "Cloud DevOps" + certificaciones cloud

========================================
MODULO 5: PROYECTO FINAL (2 semanas)
========================================

PLATAFORMA DEVOPS COMPLETA
• Pipeline CI/CD end-to-end
• Infrastructure as code
• Kubernetes cluster production-ready
• Monitoring y alerting completo
• Documentation y runbooks`
};

// API: Mensaje inicial
app.post('/api/chat', async (req, res) => {
  try {
    const { message, userId } = req.body;
    
    let response = `Trayectoria generada. Usa los botones para explorar proyectos, hacer el test de competencias, alinear tu CV o descargar el material completo.`;
    
    res.json({ response, userId: userId || 'anonymous' });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error procesando mensaje' });
  }
});

// API: Obtener trayectoria completa
app.post('/api/get-trajectory', async (req, res) => {
  try {
    const { role } = req.body;
    
    console.log('Generando trayectoria para:', role);
    
    // Verificar si es un rol predefinido
    const predefinedRoles = ['Data Engineer', 'Full Stack Developer', 'Cloud Architect', 'DevOps Engineer'];
    
    if (predefinedRoles.includes(role)) {
      const trajectory = trajectories[role] || `Trayectoria para ${role} no disponible.`;
      return res.json({ trajectory });
    }
    
    // Rol personalizado - SIEMPRE generar con Claude
    const prompt = `Genera una TRAYECTORIA DE CAPACITACION COMPLETA Y EXTREMADAMENTE DETALLADA para ${role}.

IMPORTANTE: Esta trayectoria debe ser TAN DETALLADA como las trayectorias profesionales de roles como Data Engineer o Full Stack Developer. NO escatimes en detalles.

FORMATO EXACTO (COPIA ESTE FORMATO Y EXPANDE CADA SECCION):

TRAYECTORIA DE CAPACITACION: ${role.toUpperCase()}
Duracion: 18 semanas | Nivel: Intermedio a Avanzado

========================================
MODULO 1: [NOMBRE DESCRIPTIVO DEL MODULO] (4-5 semanas)
========================================

[TEMA 1 MUY ESPECIFICO]
Competencias:
• [Competencia especifica y medible con contexto 1]
• [Competencia especifica y medible con contexto 2]
• [Competencia especifica y medible con contexto 3]
• [Competencia especifica y medible con contexto 4]
• [Competencia especifica y medible con contexto 5]
Como aprenderlo: [Curso especifico en plataforma X] + [Certificacion Y] + [Libro Z]

[TEMA 2 MUY ESPECIFICO]
Competencias:
• [Competencia especifica 1]
• [Competencia especifica 2]
• [Competencia especifica 3]
• [Competencia especifica 4]
Como aprenderlo: [Recursos especificos con nombres reales]

[TEMA 3 MUY ESPECIFICO]
Competencias:
• [Competencia especifica 1]
• [Competencia especifica 2]
• [Competencia especifica 3]
• [Competencia especifica 4]
Como aprenderlo: [Recursos especificos]

[TEMA 4 MUY ESPECIFICO]
Competencias:
• [Competencia especifica 1]
• [Competencia especifica 2]
• [Competencia especifica 3]
Como aprenderlo: [Recursos especificos]

========================================
MODULO 2: [NOMBRE DESCRIPTIVO DEL MODULO] (5-6 semanas)
========================================

[TEMA 1 MUY ESPECIFICO]
Competencias:
• [Competencia especifica 1]
• [Competencia especifica 2]
• [Competencia especifica 3]
• [Competencia especifica 4]
Como aprenderlo: [Recursos especificos]

[TEMA 2 MUY ESPECIFICO]
Competencias:
• [Competencia especifica 1]
• [Competencia especifica 2]
• [Competencia especifica 3]
Como aprenderlo: [Recursos especificos]

[TEMA 3 MUY ESPECIFICO]
Competencias:
• [Competencia especifica 1]
• [Competencia especifica 2]
• [Competencia especifica 3]
Como aprenderlo: [Recursos especificos]

[TEMA 4 MUY ESPECIFICO]
Competencias:
• [Competencia especifica 1]
• [Competencia especifica 2]
Como aprenderlo: [Recursos especificos]

========================================
MODULO 3: [NOMBRE DESCRIPTIVO DEL MODULO] (4-5 semanas)
========================================

[TEMA 1 MUY ESPECIFICO]
Competencias:
• [Competencia especifica 1]
• [Competencia especifica 2]
• [Competencia especifica 3]
Como aprenderlo: [Recursos especificos]

[TEMA 2 MUY ESPECIFICO]
Competencias:
• [Competencia especifica 1]
• [Competencia especifica 2]
• [Competencia especifica 3]
Como aprenderlo: [Recursos especificos]

[TEMA 3 MUY ESPECIFICO]
Competencias:
• [Competencia especifica 1]
• [Competencia especifica 2]
Como aprenderlo: [Recursos especificos]

========================================
MODULO 4: PROYECTO FINAL (2-3 semanas)
========================================

PROYECTO END-TO-END
• [Descripcion DETALLADA del proyecto integrador de 3-4 lineas]
• Tecnologias: [Lista completa de tecnologias y herramientas]
• Entregables: [Lista especifica de entregables]
• Resultado esperado: [Resultado medible y concreto]

REQUISITOS CRITICOS:
- Minimo 4 TEMAS por modulo
- Minimo 3-4 COMPETENCIAS por tema
- Recursos REALES (nombres de cursos, plataformas, certificaciones)
- Herramientas y tecnologias ESPECIFICAS para ${role}
- Duracion total: 18 semanas
- NO uses placeholders genericos
- SE MUY DETALLADO Y ESPECIFICO`;

    console.log('Llamando a Claude para generar trayectoria DETALLADA...');
    let trajectory = await callClaude(prompt, 3000); // Reducido de 5000 a 4000
    
    console.log('Trayectoria generada, longitud:', trajectory ? trajectory.length : 0);
    
    // Si Claude no respondió, lanzar error
    if (!trajectory) {
      console.error('[ERROR] Claude no respondió para trayectoria');
      return res.status(500).json({ 
        error: 'No se pudo generar la trayectoria. Por favor intenta de nuevo.' 
      });
    }
    
    res.json({ trajectory });
  } catch (error) {
    console.error('[ERROR] Error generando trayectoria:', error);
    res.status(500).json({ 
      error: 'Error al generar la trayectoria. Por favor intenta de nuevo.' 
    });
  }
});

// API: Proyectos
app.post('/api/projects', async (req, res) => {
  try {
    const { role } = req.body;
    
    console.log('Generando proyectos para:', role);
    
    // Verificar si es un rol predefinido
    const predefinedRoles = ['Data Engineer', 'Full Stack Developer', 'Cloud Architect', 'DevOps Engineer'];
    
    if (predefinedRoles.includes(role)) {
      // Usar contenido predefinido
      const projects = generateRealProjects(role);
      return res.json({ projects });
    }
    
    // Rol personalizado - SIEMPRE generar con Claude
    const prompt = `Genera 3 PROYECTOS PRACTICOS EXTREMADAMENTE DETALLADOS para ${role}.

IMPORTANTE: Cada proyecto debe tener FUNCIONES ESPECIFICAS y DETALLADAS, no descripciones genericas.

FORMATO EXACTO:

PROYECTOS PRACTICOS: ${role.toUpperCase()}

PROYECTO 1: [Nombre MUY especifico del proyecto]
Descripcion: [Descripcion DETALLADA de 2-3 lineas explicando QUE se construira, COMO funcionara y PARA QUE servira]

Objetivos:
• [Objetivo especifico y medible 1]
• [Objetivo especifico y medible 2]

Funcionalidades Clave:
• [Funcionalidad especifica 1]
• [Funcionalidad especifica 2]
• [Funcionalidad especifica 3]

Stack Tecnologico:
[Lista de tecnologias principales separadas por comas]

Tiempo Estimado: 3 semanas
Nivel: Junior

---

PROYECTO 2: [Nombre MUY especifico del proyecto]
Descripcion: [Descripcion DETALLADA de 2-3 lineas explicando QUE se construira, COMO funcionara y PARA QUE servira]

Objetivos:
• [Objetivo especifico y medible 1]
• [Objetivo especifico y medible 2]

Funcionalidades Clave:
• [Funcionalidad especifica 1]
• [Funcionalidad especifica 2]
• [Funcionalidad especifica 3]

Stack Tecnologico:
[Lista de tecnologias principales]

Tiempo Estimado: 5 semanas
Nivel: Mid

---

PROYECTO 3: [Nombre MUY especifico del proyecto]
Descripcion: [Descripcion DETALLADA de 2-3 lineas explicando QUE se construira, COMO funcionara y PARA QUE servira]

Objetivos:
• [Objetivo especifico y medible 1]
• [Objetivo especifico y medible 2]

Funcionalidades Clave:
• [Funcionalidad especifica 1]
• [Funcionalidad especifica 2]
• [Funcionalidad especifica 3]

Stack Tecnologico:
[Lista de tecnologias principales]

Tiempo Estimado: 8 semanas
Nivel: Senior

REQUISITOS CRITICOS:
- MAXIMO 2 objetivos por proyecto
- MAXIMO 3 funcionalidades por proyecto
- Descripciones de 2-3 lineas
- Stack tecnologico CONCISO
- SE BREVE Y DIRECTO`;

    console.log('Llamando a Claude para generar proyectos...');
    let projects = await callClaude(prompt, 2000); // Reducido de 4000 a 3000
    
    console.log('Proyectos generados, longitud:', projects ? projects.length : 0);
    
    // Si Claude no respondió, lanzar error
    if (!projects) {
      console.error('[ERROR] Claude no respondió para proyectos');
      return res.status(500).json({ 
        error: 'No se pudo generar los proyectos. Por favor intenta de nuevo.' 
      });
    }
    
    res.json({ projects });
  } catch (error) {
    console.error('[ERROR] Error generando proyectos:', error);
    res.status(500).json({ 
      error: 'Error al generar los proyectos. Por favor intenta de nuevo.' 
    });
  }
});

function generateRealProjects(role) {
  const projectsDB = {
    'Data Engineer': `PROYECTOS PRACTICOS: DATA ENGINEER

PROYECTO 1: Pipeline ETL Basico para Reportes
Descripcion: Construir un pipeline ETL simple que extraiga datos de archivos CSV, los transforme y los cargue en PostgreSQL.

Objetivos:
• Implementar extraccion y transformacion de datos
• Cargar datos en PostgreSQL para consultas

Stack Tecnologico:
Python, Pandas, PostgreSQL

Tiempo Estimado: 3 semanas
Nivel: Junior

---

PROYECTO 2: Pipeline ETL para E-commerce
Descripcion: Construir un pipeline que procese datos de ventas desde APIs y archivos, aplicando transformaciones y cargando en data warehouse.

Objetivos:
• Implementar ingestion desde multiples fuentes
• Aplicar transformaciones y validaciones de calidad

Stack Tecnologico:
Python, Apache Airflow, PostgreSQL, AWS S3, Snowflake

Tiempo Estimado: 4 semanas
Nivel: Mid

---

PROYECTO 3: Sistema de Streaming con Kafka
Descripcion: Desarrollar un sistema que procese eventos de clickstream en tiempo real para analytics a gran escala.

Objetivos:
• Procesar 10,000+ eventos por segundo
• Implementar agregaciones en tiempo real

Stack Tecnologico:
Apache Kafka, PySpark Streaming, Redis, Grafana

Tiempo Estimado: 5 semanas
Nivel: Senior`,

    'Full Stack Developer': `PROYECTOS PRACTICOS: FULL STACK DEVELOPER

PROYECTO 1: Blog Personal con CRUD
Descripcion: Desarrollar un blog personal con funcionalidades de crear, leer, actualizar y eliminar posts, con autenticacion simple.

Objetivos:
• Implementar CRUD completo para posts
• Crear sistema de autenticacion basico

Stack Tecnologico:
React, Node.js, Express, MongoDB

Tiempo Estimado: 4 semanas
Nivel: Junior

---

PROYECTO 2: Plataforma de E-learning
Descripcion: Desarrollar una aplicacion para cursos online con video streaming, quizzes interactivos y sistema de pagos.

Objetivos:
• Implementar autenticacion segura con JWT
• Integrar video streaming y pagos con Stripe

Stack Tecnologico:
React, Node.js, Express, MongoDB, AWS S3, Stripe

Tiempo Estimado: 6 semanas
Nivel: Mid

---

PROYECTO 3: Dashboard de Analytics en Tiempo Real
Descripcion: Crear un dashboard interactivo que muestre metricas de negocio actualizadas en tiempo real usando WebSockets.

Objetivos:
• Visualizar datos en tiempo real sin refresh
• Implementar graficas interactivas

Stack Tecnologico:
React, D3.js, Socket.io, Node.js, PostgreSQL, Redis

Tiempo Estimado: 6 semanas
Nivel: Senior`,

    'Cloud Architect': `PROYECTOS PRACTICOS: CLOUD ARCHITECT

PROYECTO 1: Sitio Web Estatico en S3
Descripcion: Desplegar un sitio web estatico en AWS S3 con CloudFront para CDN y certificado SSL.

Objetivos:
• Configurar bucket S3 para hosting estatico
• Implementar CloudFront con SSL

Stack Tecnologico:
AWS S3, CloudFront, Route 53, ACM

Tiempo Estimado: 2 semanas
Nivel: Junior

---

PROYECTO 2: Arquitectura Multi-Region para SaaS
Descripcion: Disenar e implementar una arquitectura altamente disponible distribuida en multiples regiones con failover automatico.

Objetivos:
• Garantizar 99.99% de uptime
• Implementar disaster recovery automatico

Stack Tecnologico:
AWS (Route 53, CloudFront, ECS, RDS), Terraform

Tiempo Estimado: 6 semanas
Nivel: Mid

---

PROYECTO 3: Plataforma Serverless de IoT
Descripcion: Construir una plataforma escalable para procesar datos de millones de dispositivos IoT con arquitectura serverless.

Objetivos:
• Procesar 1M+ mensajes por minuto
• Minimizar costos con serverless

Stack Tecnologico:
AWS Lambda, IoT Core, DynamoDB, Kinesis

Tiempo Estimado: 8 semanas
Nivel: Senior`,

    'DevOps Engineer': `PROYECTOS PRACTICOS: DEVOPS ENGINEER

PROYECTO 1: Automatizacion de Deployment
Descripcion: Crear scripts de automatizacion para deployment de una aplicacion web usando bash y Docker.

Objetivos:
• Automatizar build y deployment
• Dockerizar aplicacion web

Stack Tecnologico:
Bash, Docker, Git, Linux

Tiempo Estimado: 3 semanas
Nivel: Junior

---

PROYECTO 2: Pipeline CI/CD Completo
Descripcion: Implementar un pipeline automatizado desde commit hasta produccion con testing y rollback automatico.

Objetivos:
• Automatizar deployment completo
• Implementar blue-green deployments

Stack Tecnologico:
Jenkins, Docker, Kubernetes, Terraform

Tiempo Estimado: 5 semanas
Nivel: Mid

---

PROYECTO 3: Plataforma de Observability
Descripcion: Construir una plataforma centralizada para logs, metricas y traces de microservicios con alertas.

Objetivos:
• Centralizar logs de 20+ servicios
• Implementar distributed tracing

Stack Tecnologico:
ELK Stack, Prometheus, Grafana, Jaeger

Tiempo Estimado: 6 semanas
Nivel: Senior`
  };
  
  return projectsDB[role] || `Proyectos para ${role} no disponibles.`;
}

// API: Test de competencias
app.post('/api/competency-test', async (req, res) => {
  try {
    const { role } = req.body;
    
    console.log('Generando test para:', role);
    
    // Verificar si es un rol predefinido
    const predefinedRoles = ['Data Engineer', 'Full Stack Developer', 'Cloud Architect', 'DevOps Engineer'];
    
    if (predefinedRoles.includes(role)) {
      const test = generateRealTest(role);
      return res.json({ test, enableInput: false });
    }
    
    // Rol personalizado - SIEMPRE generar con Claude
    const prompt = `Genera un TEST DE EVALUACION COMPLETO Y REAL para ${role}.

FORMATO EXACTO (COPIA ESTE FORMATO):

TEST DE COMPETENCIAS: ${role.toUpperCase()}

PARTE 1: PREGUNTAS TECNICAS (5 preguntas)

1. [Pregunta tecnica especifica para ${role}]
a) [Opcion real]
b) [Opcion real]
c) [Opcion real]
d) [Opcion real]
RESPUESTA_CORRECTA: [letra]

2. [Pregunta tecnica especifica para ${role}]
a) [Opcion real]
b) [Opcion real]
c) [Opcion real]
d) [Opcion real]
RESPUESTA_CORRECTA: [letra]

3. [Pregunta tecnica especifica para ${role}]
a) [Opcion real]
b) [Opcion real]
c) [Opcion real]
d) [Opcion real]
RESPUESTA_CORRECTA: [letra]

4. [Pregunta tecnica especifica para ${role}]
a) [Opcion real]
b) [Opcion real]
c) [Opcion real]
d) [Opcion real]
RESPUESTA_CORRECTA: [letra]

5. [Pregunta tecnica especifica para ${role}]
a) [Opcion real]
b) [Opcion real]
c) [Opcion real]
d) [Opcion real]
RESPUESTA_CORRECTA: [letra]

PARTE 2: ESCENARIO PRACTICO

[Escenario practico BREVE Y DIRECTO para ${role}. Maximo 2-3 lineas describiendo un problema especifico que requiera solucion tecnica concreta.]

IMPORTANTE:
- Preguntas REALES y ESPECIFICAS para ${role}
- Opciones realistas y relevantes
- Escenario practico BREVE (2-3 lineas maximo)
- NO uses placeholders como [pregunta] o [opcion]
- Genera contenido COMPLETO`;

    console.log('Llamando a Claude para generar test...');
    let test = await callClaude(prompt, 1500); // Reducido de 3000 a 2000
    
    console.log('Test generado, longitud:', test ? test.length : 0);
    
    // Si Claude no respondió, lanzar error
    if (!test) {
      console.error('[ERROR] Claude no respondió para test');
      return res.status(500).json({ 
        error: 'No se pudo generar el test. Por favor intenta de nuevo.' 
      });
    }
    
    res.json({ test, enableInput: false });
  } catch (error) {
    console.error('[ERROR] Error generando test:', error);
    res.status(500).json({ 
      error: 'Error al generar el test. Por favor intenta de nuevo.' 
    });
  }
});

// API: Validar rol personalizado
app.post('/api/validate-role', async (req, res) => {
  try {
    const { role } = req.body;
    
    console.log('[Validación] Validando rol:', role);
    
    // Validación básica local primero
    if (!role || role.trim().length < 2) {
      console.log('[Validación] RECHAZADO: Rol demasiado corto');
      return res.json({ valid: false, reason: 'Rol demasiado corto' });
    }
    
    // Lista de palabras que claramente NO son roles tech
    const invalidKeywords = ['asdf', 'test', '123', 'hola', 'prueba', 'aaa', 'bbb', 'xxx', 'zzz'];
    const lowerRole = role.toLowerCase();
    
    // Verificar si contiene solo letras repetidas o sin sentido
    const hasOnlyRepeatedChars = /^(.)\1+$/.test(role.replace(/\s/g, ''));
    const hasInvalidKeyword = invalidKeywords.some(keyword => lowerRole.includes(keyword));
    
    if (hasOnlyRepeatedChars || hasInvalidKeyword) {
      console.log('[Validación] RECHAZADO: Texto sin sentido');
      return res.json({ valid: false, reason: 'No parece ser un rol real' });
    }
    
    // Verificar que tenga al menos una letra
    if (!/[a-zA-Z]/.test(role)) {
      console.log('[Validación] RECHAZADO: No contiene letras');
      return res.json({ valid: false, reason: 'Debe contener letras' });
    }
    
    // Si pasa las validaciones básicas, normalizar con Claude
    const prompt = `Normaliza este nombre de rol al formato profesional estándar: "${role}"

Responde SOLO con el nombre normalizado, nada más.

Ejemplos:
- "ml engineer" → Machine Learning Engineer
- "product manager" → Product Manager  
- "project manager" → Project Manager
- "programador python" → Python Developer
- "ux" → UX Designer`;

    console.log('[Validación] Llamando a Claude para normalizar...');
    let normalizedRole = await callClaude(prompt, 200);
    
    if (!normalizedRole || normalizedRole.length > 100) {
      console.log('[Validación] Claude no normalizó, usando capitalización simple');
      normalizedRole = role.split(' ').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      ).join(' ');
    }
    
    normalizedRole = normalizedRole.trim().replace(/\n/g, ' ').substring(0, 100);
    
    console.log('[Validación] Rol normalizado:', normalizedRole);
    console.log('[Validación] ACEPTADO');
    
    res.json({ 
      valid: true, 
      normalizedRole: normalizedRole 
    });
  } catch (error) {
    console.error('[Validación] Error:', error);
    // En caso de error, aceptar el rol tal cual
    const normalizedRole = req.body.role.split(' ').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
    res.json({ valid: true, normalizedRole });
  }
});

// API: Verificar respuestas del test
app.post('/api/verify-answers', async (req, res) => {
  try {
    const { answers, role } = req.body;
    
    // Respuestas correctas ALEATORIZADAS (no todas "a")
    const correctAnswers = {
      'q1': 'b',
      'q2': 'd',
      'q3': 'a',
      'q4': 'c',
      'q5': 'b'
    };
    
    let correct = 0;
    let total = 5;
    const results = {};
    
    Object.keys(correctAnswers).forEach(key => {
      if (answers[key] === correctAnswers[key]) {
        correct++;
        results[key] = 'correct';
      } else {
        results[key] = 'incorrect';
      }
    });
    
    const percentage = (correct / total) * 100;
    let level = 'Junior';
    if (percentage >= 80) level = 'Senior';
    else if (percentage >= 60) level = 'Mid';
    
    res.json({ 
      correct, 
      total, 
      percentage,
      level,
      results 
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error verificando respuestas' });
  }
});

// API: Evaluar respuesta de escenario
app.post('/api/evaluate-scenario', async (req, res) => {
  try {
    const { answer, role, scenario } = req.body;
    
    console.log('=== EVALUANDO RESPUESTA ===');
    console.log('Rol:', role);
    console.log('Escenario:', scenario ? scenario.substring(0, 100) + '...' : 'No proporcionado');
    console.log('Longitud respuesta:', answer ? answer.length : 0);
    console.log('Primeros 100 caracteres:', answer ? answer.substring(0, 100) : 'N/A');
    
    // Validación estricta de longitud mínima
    if (!answer || answer.length < 100) {
      console.log('RECHAZADO: Respuesta muy corta');
      return res.json({ 
        evaluation: `PUNTUACION: 0/10`,
        score: 0
      });
    }
    
    // Validar que no sea código JavaScript o código genérico (ULTRA MEJORADO)
    const codePatterns = [
      /function\s*\w*\s*\(/i,
      /const\s+\w+\s*=/i,
      /let\s+\w+\s*=/i,
      /var\s+\w+\s*=/i,
      /=>\s*\{/i,
      /console\./i,
      /import\s+/i,
      /require\s*\(/i,
      /export\s+/i,
      /<\w+\s*>/i,
      /\{\s*\w+\s*:\s*\w+\s*\}/,
      /if\s*\(/i,
      /for\s*\(/i,
      /while\s*\(/i,
      /class\s+\w+/i,
      /return\s+\w/i,
      /\w+\s*\(\s*\)\s*\{/,
      /\$\{/,
      /async\s+/i,
      /await\s+/i,
      /\.then\s*\(/i,
      /\.catch\s*\(/i,
      /new\s+\w+\s*\(/i,
      /document\./i,
      /window\./i,
      /\[\s*\d+\s*\]/,
      /\w+\.\w+\s*\(/,
      /def\s+\w+\s*\(/i,
      /print\s*\(/i,
      /from\s+\w+\s+import/i,
      /public\s+class/i,
      /private\s+\w+/i,
      /void\s+\w+\s*\(/i,
      /int\s+\w+\s*=/i,
      /String\s+\w+\s*=/i,
      /\bthis\./i,
      /\bself\./i
    ];
    
    let codeDetected = false;
    let detectedPattern = '';
    
    for (const pattern of codePatterns) {
      if (pattern.test(answer)) {
        codeDetected = true;
        detectedPattern = pattern.toString();
        break;
      }
    }
    
    // Detectar si tiene muchos símbolos de código
    const codeSymbols = (answer.match(/[{}\[\];()]/g) || []).length;
    const codeSymbolRatio = codeSymbols / answer.length;
    
    // Detectar si tiene muchos puntos y comas (típico de código)
    const semicolons = (answer.match(/;/g) || []).length;
    const semicolonRatio = semicolons / answer.length;
    
    if (codeDetected || codeSymbolRatio > 0.03 || semicolonRatio > 0.02) {
      console.log('RECHAZADO: Código detectado');
      console.log('Patrón detectado:', detectedPattern);
      console.log('Ratio de símbolos:', codeSymbolRatio);
      console.log('Ratio de punto y coma:', semicolonRatio);
      return res.json({ 
        evaluation: `PUNTUACION: 0/10`,
        score: 0
      });
    }
    
    // Validar palabras únicas (detectar respuestas repetitivas)
    const words = answer.toLowerCase().match(/\b\w+\b/g) || [];
    const uniqueWords = new Set(words);
    
    console.log('Palabras totales:', words.length);
    console.log('Palabras únicas:', uniqueWords.size);
    
    if (uniqueWords.size < 20) {
      console.log('RECHAZADO: Muy pocas palabras únicas');
      return res.json({ 
        evaluation: `PUNTUACION: 0/10`,
        score: 0
      });
    }
    
    // Validar palabras técnicas (mínimo 5 palabras > 6 caracteres)
    const technicalWords = words.filter(w => w.length > 6);
    
    console.log('Palabras técnicas (>6 chars):', technicalWords.length);
    
    if (technicalWords.length < 5) {
      console.log('RECHAZADO: Muy pocas palabras técnicas');
      return res.json({ 
        evaluation: `PUNTUACION: 0/10`,
        score: 0
      });
    }
    
    console.log('Pasó todas las validaciones, enviando a Claude...');
    
    // Construir prompt con el escenario si está disponible
    let promptIntro = `Eres un evaluador tecnico EXTREMADAMENTE ESTRICTO para ${role}.`;
    
    if (scenario && scenario.trim()) {
      promptIntro += `\n\nESCENARIO/PREGUNTA:\n"${scenario}"\n\nRESPUESTA DEL CANDIDATO:\n"${answer}"`;
    } else {
      promptIntro += `\n\nUn candidato respondio lo siguiente a un escenario practico complejo:\n"${answer}"`;
    }
    
    const prompt = `${promptIntro}

IMPORTANTE: 
- Si la respuesta contiene CODIGO (JavaScript, Python, etc.) en lugar de EXPLICACION, dar 0/10
- Si la respuesta NO responde directamente al escenario planteado, dar maximo 3/10
- Si la respuesta es generica y no especifica para el problema, dar maximo 4/10

Evalua la respuesta con MAXIMA EXIGENCIA:

CRITERIOS ESTRICTOS:
- 0-2: Respuesta inaceptable, sin comprension del problema, codigo en lugar de explicacion, o muy generica
- 3-4: Respuesta muy pobre, falta profundidad tecnica significativa o no responde al escenario
- 5-6: Respuesta basica, menciona algunos conceptos pero sin analisis profundo
- 7-8: Respuesta solida con analisis tecnico detallado (RARO)
- 9-10: Respuesta excepcional, nivel experto (MUY RARO)

REGLAS PARA ASPECTOS POSITIVOS Y AREAS DE MEJORA:
- Si la puntuacion es 0-3, NO incluir ASPECTOS POSITIVOS ni AREAS DE MEJORA
- Si la puntuacion es 4-5, mencionar 1 aspecto positivo y 2 areas de mejora
- Si la puntuacion es 6+, mencionar 2 aspectos positivos y 1-2 areas de mejora
- Los aspectos positivos deben ser ESPECIFICOS y TECNICOS

IMPORTANTE: 
- Solo respuestas EXCEPCIONALES merecen 8+
- Una respuesta "buena" es 6-7 maximo
- Se EXTREMADAMENTE CRITICO
- Si menciona codigo o sintaxis, dar maximo 3/10
- Si no analiza trade-offs, restar puntos
- Si no menciona herramientas especificas, restar puntos
- Si no responde directamente al escenario, restar puntos

Formato de respuesta:
PUNTUACION: X/10
ASPECTOS POSITIVOS:
- [punto especifico y tecnico, o OMITIR SECCION si puntuacion < 4]
AREAS DE MEJORA:
- [punto especifico, o OMITIR SECCION si puntuacion < 4]`;

    let evaluation = await callClaude(prompt, 1000);
    
    // Extraer puntuación
    let score = 2;
    const scoreMatch = evaluation ? evaluation.match(/PUNTUACION:\s*(\d+)\/10/) : null;
    if (scoreMatch) {
      score = parseInt(scoreMatch[1]);
    }
    
    console.log('Puntuación de Claude:', score);
    
    // Si Claude da una puntuación muy alta, reducirla (ser más estricto)
    if (score > 6) {
      const oldScore = score;
      score = Math.max(4, score - 2);
      evaluation = evaluation.replace(/PUNTUACION:\s*\d+\/10/, `PUNTUACION: ${score}/10`);
      console.log('Puntuación reducida de', oldScore, 'a', score);
    }
    
    if (!evaluation) {
      console.log('Claude no respondió, usando evaluación por defecto');
      evaluation = `PUNTUACION: 2/10`;
      score = 2;
    }
    
    console.log('Puntuación final:', score);
    console.log('=== FIN EVALUACION ===\n');
    
    res.json({ evaluation, score });
  } catch (error) {
    console.error('Error en evaluación:', error);
    res.json({ 
      evaluation: `PUNTUACION: 2/10`,
      score: 2
    });
  }
});

function generateRealTest(role) {
  const testsDB = {
    'Data Engineer': `TEST DE COMPETENCIAS: DATA ENGINEER

PARTE 1: PREGUNTAS TECNICAS (5 preguntas)

1. Cual es la diferencia principal entre ETL y ELT?
a) ETL transforma antes de cargar, ELT carga antes de transformar
b) ETL es mas rapido que ELT
c) ELT solo funciona en la nube
d) No hay diferencia
RESPUESTA_CORRECTA: a

2. En Spark, que son las transformaciones lazy?
a) Son mas lentas que las acciones
b) Se ejecutan solo cuando se llama una accion
c) No devuelven resultados
d) Solo funcionan con RDDs
RESPUESTA_CORRECTA: b

3. Para que sirve Apache Airflow?
a) Procesar datos en tiempo real
b) Almacenar datos
c) Orquestar y programar workflows de datos
d) Visualizar datos
RESPUESTA_CORRECTA: c

4. Que es partitioning en bases de datos?
a) Crear copias de seguridad
b) Encriptar datos
c) Comprimir datos
d) Dividir tablas grandes en segmentos mas pequenos
RESPUESTA_CORRECTA: d

5. Que es idempotencia en pipelines?
a) Procesar datos mas rapido
b) Ejecutar multiples veces produce el mismo resultado
c) Usar menos memoria
d) Ejecutar en paralelo
RESPUESTA_CORRECTA: b

PARTE 2: ESCENARIO PRACTICO

Tu pipeline ETL falla a las 3 AM procesando 10 TB de datos. Los usuarios necesitan los reportes a las 8 AM. Como lo resolverias?`,

    'Full Stack Developer': `TEST DE COMPETENCIAS: FULL STACK DEVELOPER

PARTE 1: PREGUNTAS TECNICAS (5 preguntas)

1. Que es el Virtual DOM en React?
a) Un servidor virtual
b) Una base de datos
c) Una representacion en memoria del DOM real
d) Un framework CSS
RESPUESTA_CORRECTA: c

2. Diferencia entre let, const y var?
a) No hay diferencia
b) const es mas rapido
c) var es mas moderno
d) let y const tienen block scope, var tiene function scope
RESPUESTA_CORRECTA: d

3. Que es middleware en Express?
a) Una base de datos
b) Funciones que tienen acceso a req, res y next
c) Un framework frontend
d) Un servidor web
RESPUESTA_CORRECTA: b

4. Para que sirve useEffect en React?
a) Crear componentes
b) Estilizar elementos
c) Hacer routing
d) Manejar side effects y lifecycle
RESPUESTA_CORRECTA: d

5. Que es JWT?
a) Una base de datos
b) Un framework
c) JSON Web Token para autenticacion stateless
d) Un servidor
RESPUESTA_CORRECTA: c

PARTE 2: ESCENARIO PRACTICO

Tu aplicacion React es lenta y tarda 5 segundos en cargar. Los usuarios se quejan del performance. Que herramientas usarias y que optimizaciones aplicarias?`,

    'Cloud Architect': `TEST DE COMPETENCIAS: CLOUD ARCHITECT

PARTE 1: PREGUNTAS TECNICAS (5 preguntas)

1. Que es Multi-AZ en AWS?
a) Usar multiples regiones
b) Desplegar recursos en multiples zonas de disponibilidad para alta disponibilidad
c) Tener multiples cuentas
d) Configurar multiples VPCs
RESPUESTA_CORRECTA: b

2. Diferencia entre ELB y ALB?
a) No hay diferencia
b) ELB es mas rapido
c) ALB solo funciona con EC2
d) ALB opera en capa 7 (HTTP), ELB en capa 4 (TCP)
RESPUESTA_CORRECTA: d

3. Que es RTO y RPO en disaster recovery?
a) Son lo mismo
b) Solo aplican a backups
c) RTO es tiempo de recuperacion, RPO es punto de recuperacion de datos
d) Son metricas de performance
RESPUESTA_CORRECTA: c

4. Para que sirve CloudFormation?
a) Monitorear aplicaciones
b) Infrastructure as Code para provisionar recursos AWS
c) Crear backups
d) Gestionar usuarios
RESPUESTA_CORRECTA: b

5. Que es un VPC?
a) Un servidor virtual
b) Un tipo de instancia EC2
c) Un servicio de base de datos
d) Red virtual privada aislada en AWS
RESPUESTA_CORRECTA: d

PARTE 2: ESCENARIO PRACTICO

Necesitas disenar una arquitectura multi-region para una aplicacion critica que requiere 99.99% uptime. Como garantizarias alta disponibilidad y que servicios AWS usarias?`,

    'DevOps Engineer': `TEST DE COMPETENCIAS: DEVOPS ENGINEER

PARTE 1: PREGUNTAS TECNICAS (5 preguntas)

1. Que es CI/CD?
a) Un tipo de servidor
b) Una base de datos
c) Continuous Integration y Continuous Deployment para automatizar releases
d) Un lenguaje de programacion
RESPUESTA_CORRECTA: c

2. Diferencia entre Docker y Kubernetes?
a) Son lo mismo
b) Kubernetes es mas rapido
c) Docker solo funciona en Linux
d) Docker es containerizacion, Kubernetes es orchestration
RESPUESTA_CORRECTA: d

3. Que es Infrastructure as Code?
a) Programar aplicaciones
b) Crear scripts de backup
c) Gestionar infraestructura mediante codigo versionado
d) Configurar servidores manualmente
RESPUESTA_CORRECTA: c

4. Para que sirve Prometheus?
a) Deployment de aplicaciones
b) Gestionar containers
c) Crear backups
d) Monitoreo y alerting de metricas
RESPUESTA_CORRECTA: d

5. Que es un pipeline de CI/CD?
a) Un tipo de servidor
b) Automatizacion de build, test y deploy
c) Una base de datos
d) Un framework
RESPUESTA_CORRECTA: b

PARTE 2: ESCENARIO PRACTICO

Tu pipeline de CI/CD falla en produccion y los usuarios no pueden acceder a la aplicacion. Como identificarias el problema y que estrategia de rollback implementarias?`
  };
  
  return testsDB[role] || `Test para ${role} no disponible.`;
}

// API: Alinear CV
app.post('/api/align-cv', async (req, res) => {
  try {
    const { role, currentCV } = req.body;
    
    let prompt;
    
    if (currentCV && currentCV !== 'CV proporcionado por el usuario' && currentCV.length > 50) {
      // Usuario subió su CV - ajustarlo al rol sin inventar
      console.log('Procesando CV real del usuario, longitud:', currentCV.length);
      
      prompt = `Eres un experto en optimizacion de CVs. Tu trabajo es ADAPTAR el CV real del usuario al rol objetivo.

ROL OBJETIVO: ${role}

CV ACTUAL DEL USUARIO (TEXTO EXTRAIDO DEL PDF):
"""
${currentCV}
"""

INSTRUCCIONES ABSOLUTAMENTE CRITICAS:

1. LEE TODO EL CV PRIMERO - Identifica:
   - Nombre y contacto
   - Educacion (titulos, universidades, años)
   - Experiencia laboral (empresas, cargos, fechas)
   - Habilidades mencionadas
   - Certificaciones (si hay)
   - Proyectos (si hay)

2. USA SOLO INFORMACION REAL:
   - NO inventes empresas donde no ha trabajado
   - NO inventes titulos universitarios que no tiene
   - NO inventes certificaciones que no tiene
   - NO inventes proyectos que no estan mencionados

3. INCLUYE TODAS LAS EXPERIENCIAS, EDUCACION Y CERTIFICACIONES:
   - Si el CV tiene 5 trabajos, incluye los 5 trabajos
   - Si el CV tiene 3 titulos universitarios, incluye los 3
   - Si el CV tiene 10 certificaciones, incluye las 10
   - NO omitas ninguna experiencia laboral
   - NO omitas ninguna certificacion
   - NO omitas ninguna educacion
   - NO selecciones solo "las principales" - incluye TODAS

4. ADAPTA LAS FUNCIONES AL ROL:
   - Toma las experiencias REALES del CV
   - REESCRIBE las funciones/responsabilidades para que suenen relevantes a ${role}
   - Usa verbos de accion y enfoque en resultados
   - Destaca habilidades transferibles

5. PERFIL PROFESIONAL:
   - Usa la experiencia REAL del CV
   - Enfoca en como esa experiencia es relevante para ${role}
   - Menciona habilidades transferibles

6. EDUCACION:
   - Copia EXACTAMENTE la educacion del CV
   - NO cambies nombres de universidades
   - NO cambies titulos

EJEMPLO DE ADAPTACION:
Si el CV dice: "Analista de datos en Empresa X"
Y el rol objetivo es "Project Manager"
Adapta asi: "Analista de Datos | Empresa X | 2020-2022
- Gestioné proyectos de analisis de datos coordinando con equipos multifuncionales
- Lideré la implementacion de dashboards, cumpliendo plazos y presupuestos
- Comuniqué insights tecnicos a stakeholders no tecnicos"

FORMATO DE SALIDA (ATS-FRIENDLY):

Curriculum Vitae - ${role}

PERFIL PROFESIONAL
[Reescribe usando experiencia REAL, enfocado a ${role}. 2-3 lineas.]

EXPERIENCIA PROFESIONAL

[INCLUYE TODAS LAS EXPERIENCIAS DEL CV - NO OMITAS NINGUNA]

[Cargo REAL] | [Empresa REAL]
[Fechas REALES]
• [Funcion adaptada 1]
• [Funcion adaptada 2]
• [Funcion adaptada 3]

[Repite para CADA experiencia del CV - si hay 5, incluye las 5]

HABILIDADES CLAVE
[Organiza en categorias relevantes a ${role}]
• [Categoria 1]: [habilidades]
• [Categoria 2]: [habilidades]

EDUCACION
[INCLUYE TODA LA EDUCACION DEL CV - NO OMITAS NINGUNA]

[Titulo REAL] | [Universidad REAL] | [Año REAL]

[Repite para CADA titulo del CV]

CERTIFICACIONES
[INCLUYE TODAS LAS CERTIFICACIONES DEL CV - NO OMITAS NINGUNA]
[Si no hay, omite esta seccion]

LOGROS DESTACADOS
[Si hay proyectos o logros en el CV, destacalos aqui]
[Si no hay, omite esta seccion]

KEYWORDS ATS
[15-20 keywords relevantes a ${role}]

IMPORTANTE:
- USA TODAS las experiencias del CV original
- USA TODA la educacion del CV original
- USA TODAS las certificaciones del CV original
- NO selecciones solo "las principales"
- Mantiene formato ATS-friendly (sin tablas, sin graficos)

RECUERDA: 
- INCLUYE TODO del CV original
- ADAPTA las funciones al rol objetivo
- NO INVENTES nada`;
    } else {
      // Generar template desde cero
      prompt = `Genera un CV PROFESIONAL Y COMPLETO para ${role}. NO uses placeholders.

Perfil Profesional:
[2-3 lineas especificas con keywords reales del rol]

Experiencia Profesional:
[Titulo especifico] | [Empresa ejemplo realista]
[Fecha] - [Fecha]
- [Logro cuantificable especifico 1]
- [Logro cuantificable especifico 2]
- [Logro cuantificable especifico 3]

[Repite para 2-3 experiencias]

Habilidades Tecnicas:
Lenguajes: [lista especifica]
Frameworks: [lista especifica]
Herramientas: [lista especifica]
Cloud: [lista especifica]

Educacion:
[Titulo especifico] | [Universidad ejemplo]
[Año]

Certificaciones:
- [Certificacion real 1]
- [Certificacion real 2]
- [Certificacion real 3]

Proyectos Destacados:
[Nombre especifico del proyecto]
- [Descripcion detallada]
- Tecnologias: [lista especifica]
- Resultado: [impacto cuantificable]

Keywords ATS: [15-20 keywords especificas separadas por comas]

IMPORTANTE: Genera contenido REAL y ESPECIFICO, no placeholders.`;
    }

    console.log('Llamando a Claude para generar/ajustar CV...');
    let cvAnalysis = await callClaude(prompt, 3000); // Reducido de 5000 a 4000
    
    console.log('CV generado, longitud:', cvAnalysis ? cvAnalysis.length : 0);
    
    // Si Claude no respondió, lanzar error
    if (!cvAnalysis) {
      console.error('[ERROR] Claude no respondió para CV');
      return res.status(500).json({ 
        error: 'No se pudo generar el CV. Por favor intenta de nuevo.' 
      });
    }
    
    res.json({ cvAnalysis });
  } catch (error) {
    console.error('[ERROR] Error generando CV:', error);
    res.status(500).json({ 
      error: 'Error al generar el CV. Por favor intenta de nuevo.' 
    });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📱 Abre tu navegador y visita la aplicación`);
});
