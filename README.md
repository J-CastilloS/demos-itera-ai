# 🚀 SkillPath AI - Chatbot de Capacitación con IA

Plataforma web de capacitación técnica que usa AWS Bedrock (Claude 3.5 Sonnet) para generar trayectorias personalizadas, proyectos prácticos y evaluaciones de competencias.

## ✨ Funcionalidades

- **Trayectorias de Capacitación**: Planes de 16-20 semanas con módulos detallados por rol técnico
- **Proyectos Prácticos**: 3 proyectos por nivel (Junior, Mid, Senior) con stack tecnológico específico
- **Test de Competencias**: Evaluación en 2 partes (preguntas técnicas + escenario práctico) con IA
- **Alineación de CV**: Optimización automática de CV para roles específicos (subir PDF o generar template)
- **Descarga PDF**: Material completo descargable con diseño profesional
- **Roles Personalizados**: Genera contenido para cualquier rol técnico mediante IA

## 🎓 Roles Predefinidos

Data Engineer | Full Stack Developer | Cloud Architect | DevOps Engineer

## 🛠️ Stack Tecnológico

**Frontend**: HTML5, CSS3, JavaScript vanilla  
**Backend**: Node.js, Express  
**IA**: AWS Bedrock (Claude 3.5 Sonnet v2)  
**PDF**: jsPDF, PDF.js

## ⚙️ Instalación

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar .env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=tu_key
AWS_SECRET_ACCESS_KEY=tu_secret
PORT=3000

# 3. Iniciar servidor
node server-simple.js
# o en Windows: iniciar.bat

# 4. Abrir navegador
http://localhost:3000
```

## 📊 Sistema de Evaluación

**Parte 1 (50%)**: 5 preguntas técnicas de opción múltiple  
**Parte 2 (50%)**: Escenario práctico con respuesta abierta (mínimo 100 caracteres)

**Validaciones automáticas**:
- Código detectado → 0/10
- Respuesta < 100 chars → 0/10
- Respuesta repetitiva → 1/10
- Sin términos técnicos → 2/10
- Respuesta válida → 4-6/10
- Respuesta excepcional → 7-8/10 (raro)

**Resultado final**: Combina ambas partes y determina nivel (Junior/Mid/Senior)

## 📁 Estructura

```
skillpath-ai/
├── public/
│   ├── app.js          # Frontend (1334 líneas)
│   ├── index.html      # UI
│   └── styles.css      # Estilos (1200+ líneas)
├── server-simple.js    # Backend + AWS Bedrock (1876 líneas)
├── package.json        # Dependencias
└── .env                # Credenciales AWS
```

## 📝 API Endpoints

```
POST /api/chat                  # Mensaje inicial
POST /api/get-trajectory        # Obtener trayectoria completa
POST /api/projects              # Generar proyectos prácticos
POST /api/competency-test       # Generar test de competencias
POST /api/verify-answers        # Verificar respuestas Parte 1
POST /api/evaluate-scenario     # Evaluar respuesta Parte 2
POST /api/align-cv              # Alinear/generar CV
POST /api/validate-role         # Validar rol personalizado
```

## 🎨 Características de UI

- Interfaz estilo app móvil (max-width: 480px)
- Gradientes animados en header
- Chat con scroll automático
- Botones interactivos con efectos hover
- Diseño responsive
- Animaciones CSS suaves

## 🔒 Seguridad

- Variables de entorno para credenciales AWS
- Validación de inputs en servidor
- Detección de código malicioso en respuestas
- Sanitización de datos

---

**Versión**: 1.0.0 | **Desarrollado para**: SkillPath AI
