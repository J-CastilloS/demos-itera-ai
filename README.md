# Demos Itera AI MX

Repositorio de demos técnicas desarrolladas por **Itera AI MX** para presentaciones a clientes. Cada demo vive en su propia rama e ilustra un caso de uso diferente de inteligencia artificial sobre AWS.

---

## Demos disponibles

### 🧾 Demo Extractor Inteligente
**Rama:** `demo-extractor-inteligente`

Sistema serverless de procesamiento automático de facturas. El usuario sube documentos (PDF, PNG, JPG) y la aplicación extrae de forma automática los datos clave: proveedor, cliente, items, montos e impuestos. Utiliza AWS Textract para OCR con múltiples métodos de respaldo y AWS Bedrock (Claude Haiku 4.5) para estructurar la información extraída en JSON. Incluye dashboard con métricas, estadísticas interactivas y vista previa de documentos.

**Stack:** React + TypeScript + Vite · Lambda (Node.js) · S3 · DynamoDB · Textract · Bedrock · CDK · Amplify

**Demo en vivo:** https://demo-extractor-inteligente.d3lcd1epx9jbvd.amplifyapp.com/

---

### 🎓 Demo SkillPath AI — Asistente de Capacitación
**Rama:** `demo-asistente-capacitacion`

Asistente inteligente que genera trayectorias de aprendizaje personalizadas para roles técnicos. A partir del perfil del usuario produce un plan de capacitación paso a paso, proyectos prácticos progresivos (básico → intermedio → avanzado), tests de competencias y recomendaciones para optimizar el CV. Los resultados se pueden exportar como PDF.

**Stack:** HTML5 + CSS3 + JavaScript Vanilla · Lambda (Node.js) · Bedrock (Claude 3.5 Sonnet) · Amplify

**Demo en vivo:** https://demo-asistente-capacitacion.d23cgxbjapz4ov.amplifyapp.com

---

### 🎥 Demo Detección de Objetos en Video
**Rama:** `demo-rekognition-intexus`

Aplicación web que permite subir un video y detectar automáticamente los objetos presentes en él mediante AWS Rekognition. El video se almacena en S3, una Lambda orquesta el trabajo asíncrono de análisis y el frontend consulta el estado hasta mostrar los resultados con etiquetas y niveles de confianza.

**Stack:** Next.js 14 · Lambda (Node.js) · S3 · Rekognition · Amplify

---

### 🔲 Demo Sandbox QuickSuite Embedded for Web Applications
**Rama:** `demo-sandbox-quicksuite-embedded`

*(En desarrollo)*

---

© 2026 Itera AI MX. Uso exclusivo para demostraciones a clientes.
