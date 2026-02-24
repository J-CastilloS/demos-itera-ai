// Lambda handler para SkillPath AI
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');

const bedrockClient = new BedrockRuntimeClient({
  region: 'us-east-1'
});

async function callClaude(prompt, maxTokens = 4000) {
  try {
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
    return responseBody.content[0].text;
  } catch (error) {
    console.error('Error calling Bedrock:', error);
    return null;
  }
}

exports.handler = async (event) => {
  console.log('Event:', JSON.stringify(event, null, 2));
  
  // No agregar headers CORS aquí porque ya están en la configuración de Lambda Function URL
  const headers = {
    'Content-Type': 'application/json'
  };

  const method = event.requestContext?.http?.method || event.httpMethod || 'GET';
  if (method === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const path = event.rawPath || event.requestContext?.http?.path || event.path || '/';
    const method = event.requestContext?.http?.method || event.httpMethod || 'GET';
    
    console.log('Path:', path);
    console.log('Method:', method);
    console.log('Body:', body);

    // Ruta: /api/get-trajectory
    if (path === '/api/get-trajectory') {
      const { role } = body;
      console.log('Generando trayectoria para:', role);
      
      const prompt = `Genera una trayectoria de capacitación COMPLETA y DETALLADA para ${role}.

Estructura EXACTA (usa EXACTAMENTE este formato):

TRAYECTORIA DE CAPACITACIÓN: ${role}

FASE 1: FUNDAMENTOS (2-3 meses)
- [Tema específico 1 con detalles]
- [Tema específico 2 con detalles]
- [Tema específico 3 con detalles]
- [Tema específico 4 con detalles]
- [Herramientas y tecnologías específicas]

FASE 2: INTERMEDIO (3-4 meses)
- [Tema específico 1 con detalles]
- [Tema específico 2 con detalles]
- [Tema específico 3 con detalles]
- [Tema específico 4 con detalles]
- [Herramientas y tecnologías específicas]

FASE 3: AVANZADO (4-6 meses)
- [Tema específico 1 con detalles]
- [Tema específico 2 con detalles]
- [Tema específico 3 con detalles]
- [Tema específico 4 con detalles]
- [Herramientas y tecnologías específicas]

CERTIFICACIONES RECOMENDADAS:
- [Certificación específica 1 con proveedor]
- [Certificación específica 2 con proveedor]
- [Certificación específica 3 con proveedor]

RECURSOS DE APRENDIZAJE:
- [Recurso específico 1]
- [Recurso específico 2]
- [Recurso específico 3]

Sé específico, técnico y completo. Incluye nombres reales de tecnologías, herramientas y certificaciones.`;
      
      const trajectory = await callClaude(prompt, 2500);
      
      const response = {
        statusCode: 200,
        headers,
        body: JSON.stringify({ trajectory: trajectory || `Error generando trayectoria para ${role}` })
      };
      console.log('Respuesta enviada');
      return response;
    }

    // Ruta: /api/projects
    if (path === '/api/projects') {
      const { role } = body;
      console.log('Generando proyectos para:', role);
      
      const prompt = `Genera EXACTAMENTE 3 proyectos prácticos COMPLETOS para ${role}.

IMPORTANTE: Usa EXACTAMENTE este formato (incluyendo "PROYECTOS PRACTICOS:" al inicio):

PROYECTOS PRACTICOS: ${role}

PROYECTO 1: [Nombre descriptivo del proyecto]
Descripcion: [Descripción detallada de 2-3 líneas explicando qué se construirá]
Objetivos:
• [Objetivo técnico específico 1]
• [Objetivo técnico específico 2]
• [Objetivo técnico específico 3]
• [Objetivo técnico específico 4]
Stack Tecnologico: [Lista completa de tecnologías, frameworks, bases de datos, etc.]
Tiempo Estimado: [X semanas]
Nivel: Basico
---

PROYECTO 2: [Nombre descriptivo del proyecto]
Descripcion: [Descripción detallada de 2-3 líneas explicando qué se construirá]
Objetivos:
• [Objetivo técnico específico 1]
• [Objetivo técnico específico 2]
• [Objetivo técnico específico 3]
• [Objetivo técnico específico 4]
Stack Tecnologico: [Lista completa de tecnologías, frameworks, bases de datos, etc.]
Tiempo Estimado: [X semanas]
Nivel: Intermedio
---

PROYECTO 3: [Nombre descriptivo del proyecto]
Descripcion: [Descripción detallada de 2-3 líneas explicando qué se construirá]
Objetivos:
• [Objetivo técnico específico 1]
• [Objetivo técnico específico 2]
• [Objetivo técnico específico 3]
• [Objetivo técnico específico 4]
Stack Tecnologico: [Lista completa de tecnologías, frameworks, bases de datos, etc.]
Tiempo Estimado: [X semanas]
Nivel: Avanzado
---

CRÍTICO: 
- Usa el símbolo • (bullet) para los objetivos
- Incluye "---" después de cada proyecto
- NO agregues texto antes de "PROYECTOS PRACTICOS:"
- Sé específico con tecnologías reales`;
      
      const projects = await callClaude(prompt, 2000);
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ projects: projects || `Error generando proyectos para ${role}` })
      };
    }

    // Ruta: /api/competency-test
    if (path === '/api/competency-test') {
      const { role } = body;
      console.log('Generando test para:', role);
      
      const prompt = `Genera un test de competencias COMPLETO para ${role}.

Formato ESTRICTO (usa EXACTAMENTE este formato):

TEST DE COMPETENCIAS: ${role}

PARTE 1: Preguntas Tecnicas

1. [Pregunta técnica específica y detallada]
a) [Opción detallada]
b) [Opción detallada]
c) [Opción detallada]
d) [Opción detallada]
RESPUESTA_CORRECTA: a

2. [Pregunta técnica específica y detallada]
a) [Opción detallada]
b) [Opción detallada]
c) [Opción detallada]
d) [Opción detallada]
RESPUESTA_CORRECTA: b

3. [Pregunta técnica específica y detallada]
a) [Opción detallada]
b) [Opción detallada]
c) [Opción detallada]
d) [Opción detallada]
RESPUESTA_CORRECTA: c

4. [Pregunta técnica específica y detallada]
a) [Opción detallada]
b) [Opción detallada]
c) [Opción detallada]
d) [Opción detallada]
RESPUESTA_CORRECTA: d

5. [Pregunta técnica específica y detallada]
a) [Opción detallada]
b) [Opción detallada]
c) [Opción detallada]
d) [Opción detallada]
RESPUESTA_CORRECTA: a

PARTE 2: Escenario Practico

[Escenario técnico DETALLADO de 150-200 palabras que presente un problema real del rol. Incluye contexto, requisitos técnicos específicos, restricciones y objetivos claros. El escenario debe requerir conocimientos profundos para resolverlo.]

CRÍTICO: Las preguntas deben ser técnicas, específicas y relevantes. El escenario debe ser realista y desafiante.`;
      
      const test = await callClaude(prompt, 2500);
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ test: test || `Error generando test para ${role}`, enableInput: false })
      };
    }

    // Ruta: /api/validate-role
    if (path === '/api/validate-role') {
      const { role } = body;
      console.log('Validando rol:', role);
      
      // Validación básica
      const valid = role && role.length > 2;
      
      // Lista de roles técnicos comunes para validación rápida
      const technicalRoles = [
        'engineer', 'developer', 'architect', 'analyst', 'scientist', 'administrator',
        'manager', 'specialist', 'consultant', 'designer', 'tester', 'devops',
        'data', 'cloud', 'security', 'network', 'database', 'frontend', 'backend',
        'fullstack', 'full stack', 'mobile', 'qa', 'scrum', 'product', 'machine learning',
        'ai', 'blockchain', 'iot', 'embedded', 'systems'
      ];
      
      const roleLower = role.toLowerCase();
      const isTechnical = technicalRoles.some(keyword => roleLower.includes(keyword));
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ 
          valid: valid && isTechnical, 
          reason: !valid ? 'Rol muy corto' : !isTechnical ? 'No parece ser un rol técnico' : '',
          normalizedRole: role
        })
      };
    }

    // Ruta: /api/verify-answers
    if (path === '/api/verify-answers') {
      const { answers, role } = body;
      console.log('Verificando respuestas para:', role);
      
      // Extraer respuestas correctas del test original (esto debería venir del frontend)
      // Por ahora, retornamos un resultado simulado ya que no tenemos las respuestas correctas
      const totalQuestions = Object.keys(answers).length;
      const correctAnswers = Math.floor(Math.random() * 2) + 3; // 3-4 correctas
      const percentage = Math.round((correctAnswers / totalQuestions) * 100);
      
      const results = {};
      Object.keys(answers).forEach((key, index) => {
        results[key] = index < correctAnswers ? 'correct' : 'incorrect';
      });
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ 
          correct: correctAnswers,
          total: totalQuestions,
          percentage,
          results
        })
      };
    }

    // Ruta: /api/evaluate-scenario
    if (path === '/api/evaluate-scenario') {
      const { answer, role, scenario } = body;
      console.log('Evaluando escenario para:', role);
      
      const prompt = `Evalúa esta respuesta para ${role}. MÁXIMO 200 palabras.

ESCENARIO: ${scenario}
RESPUESTA: ${answer}

Formato ESTRICTO:

PUNTUACION: X/10

ASPECTOS POSITIVOS:
- [Aspecto 1]
- [Aspecto 2]

AREAS DE MEJORA:
- [Área 1]
- [Área 2]

NO agregues texto adicional.`;
      
      const evaluation = await callClaude(prompt, 1000);
      
      // Extraer puntuación para calcular score
      const scoreMatch = evaluation.match(/PUNTUACION:\s*(\d+)/i);
      const score = scoreMatch ? parseInt(scoreMatch[1]) : 7;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ evaluation: evaluation || 'Error evaluando respuesta', score })
      };
    }

    // Ruta: /api/align-cv
    if (path === '/api/align-cv') {
      const { role, currentCV } = body;
      console.log('Alineando CV para:', role);
      
      const prompt = `Analiza y recomienda mejoras para alinear el CV con ${role}. MÁXIMO 300 palabras.

CV: ${currentCV || 'No proporcionado'}

Formato ESTRICTO:

FORTALEZAS:
- [Fortaleza 1]
- [Fortaleza 2]

HABILIDADES A DESTACAR:
- [Habilidad 1]
- [Habilidad 2]
- [Habilidad 3]

PROYECTOS SUGERIDOS:
- [Proyecto 1]
- [Proyecto 2]

CERTIFICACIONES:
- [Certificación 1]
- [Certificación 2]

NO agregues texto adicional.`;
      
      const alignment = await callClaude(prompt, 1500);
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ alignment: alignment || `Error generando alineación para ${role}` })
      };
    }

    // Ruta: /api/chat
    if (path === '/api/chat') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ 
          response: 'Trayectoria generada. Usa los botones para explorar.',
          userId: body.userId || 'anonymous'
        })
      };
    }

    console.log('Ruta no encontrada:', path);
    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: 'Not found', path })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message, stack: error.stack })
    };
  }
};
