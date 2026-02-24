// Lambda handler para SkillPath AI
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');

const bedrockClient = new BedrockRuntimeClient({
  region: process.env.AWS_REGION || 'us-east-1'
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

const trajectories = {
  'Data Engineer': 'TRAYECTORIA COMPLETA DATA ENGINEER...',
  'Full Stack Developer': 'TRAYECTORIA COMPLETA FULL STACK...',
  'Cloud Architect': 'TRAYECTORIA COMPLETA CLOUD ARCHITECT...',
  'DevOps Engineer': 'TRAYECTORIA COMPLETA DEVOPS...'
};

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const path = event.path || event.rawPath;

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

    // Ruta: /api/get-trajectory
    if (path === '/api/get-trajectory') {
      const { role } = body;
      const predefinedRoles = ['Data Engineer', 'Full Stack Developer', 'Cloud Architect', 'DevOps Engineer'];
      
      if (predefinedRoles.includes(role)) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ trajectory: trajectories[role] || `Trayectoria para ${role}` })
        };
      }

      // Rol personalizado - generar con Claude
      const prompt = `Genera una TRAYECTORIA DE CAPACITACION COMPLETA para ${role}...`;
      const trajectory = await callClaude(prompt, 3000);
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ trajectory: trajectory || `Trayectoria para ${role}` })
      };
    }

    // Ruta: /api/projects
    if (path === '/api/projects') {
      const { role } = body;
      const projects = `PROYECTOS PRACTICOS: ${role.toUpperCase()}\n\nProyecto 1...\nProyecto 2...\nProyecto 3...`;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ projects })
      };
    }

    // Ruta: /api/test
    if (path === '/api/test') {
      const { role } = body;
      const test = `TEST DE COMPETENCIAS: ${role.toUpperCase()}\n\nPregunta 1...\nPregunta 2...`;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ test })
      };
    }

    // Ruta: /api/cv-alignment
    if (path === '/api/cv-alignment') {
      const { role, cv } = body;
      const alignment = `ALINEACION DE CV PARA: ${role}\n\nRecomendaciones...`;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ alignment })
      };
    }

    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: 'Not found' })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};
