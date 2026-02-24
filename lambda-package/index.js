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
  
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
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
      
      const trajectory = `TRAYECTORIA DE CAPACITACIÓN: ${role}

FASE 1: FUNDAMENTOS (2-3 meses)
- Conceptos básicos y fundamentos
- Herramientas esenciales
- Primeros proyectos prácticos

FASE 2: INTERMEDIO (3-4 meses)
- Técnicas avanzadas
- Mejores prácticas
- Proyectos de complejidad media

FASE 3: AVANZADO (4-6 meses)
- Arquitectura y diseño
- Optimización y escalabilidad
- Proyectos empresariales

CERTIFICACIONES RECOMENDADAS:
- Certificación nivel básico
- Certificación nivel intermedio
- Certificación nivel avanzado`;
      
      const response = {
        statusCode: 200,
        headers,
        body: JSON.stringify({ trajectory })
      };
      console.log('Respuesta:', JSON.stringify(response));
      return response;
    }

    // Ruta: /api/projects
    if (path === '/api/projects') {
      const { role } = body;
      console.log('Generando proyectos para:', role);
      
      const projects = `PROYECTOS PRACTICOS: ${role}\n\nProyecto 1: Sistema básico\nProyecto 2: Aplicación intermedia\nProyecto 3: Proyecto avanzado`;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ projects })
      };
    }

    // Ruta: /api/competency-test
    if (path === '/api/competency-test') {
      const { role } = body;
      console.log('Generando test para:', role);
      
      const test = `TEST DE COMPETENCIAS: ${role}\n\n1. Pregunta técnica 1\na) Opción A\nb) Opción B\nc) Opción C\nd) Opción D\nRESPUESTA_CORRECTA: a`;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ test, enableInput: false })
      };
    }

    // Ruta: /api/validate-role
    if (path === '/api/validate-role') {
      const { role } = body;
      console.log('Validando rol:', role);
      
      const valid = role && role.length > 2;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ valid, reason: valid ? '' : 'Rol inválido' })
      };
    }

    // Ruta: /api/verify-answers
    if (path === '/api/verify-answers') {
      const { answers, role } = body;
      console.log('Verificando respuestas para:', role);
      
      const result = `Resultados del test para ${role}:\nRespuestas correctas: 3/5\nCalificación: 60%`;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ result })
      };
    }

    // Ruta: /api/evaluate-scenario
    if (path === '/api/evaluate-scenario') {
      const { answer, role, scenario } = body;
      console.log('Evaluando escenario para:', role);
      
      const evaluation = `Evaluación de tu respuesta:\n\nTu solución es correcta. Bien hecho!`;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ evaluation })
      };
    }

    // Ruta: /api/align-cv
    if (path === '/api/align-cv') {
      const { role, currentCV } = body;
      console.log('Alineando CV para:', role);
      
      const alignment = `ALINEACIÓN DE CV PARA: ${role}\n\nRecomendaciones:\n1. Agregar experiencia en...\n2. Destacar habilidades en...\n3. Incluir proyectos de...`;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ alignment })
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
