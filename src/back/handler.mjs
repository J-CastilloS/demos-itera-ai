/**
 * Lambda handler — genera la URL firmada de QuickSight para un registered user.
 * En produccion este archivo es el entry point del Lambda que esta detras de API Gateway.
 * Localmente se puede ejecutar via local.mjs (Express wrapper).
 */
import {
  QuickSightClient,
  GenerateEmbedUrlForRegisteredUserCommand
} from '@aws-sdk/client-quicksight';

const ACCOUNT_ID      = process.env.QS_ACCOUNT_ID      || '963753594188';
const REGION          = process.env.QS_REGION          || 'us-east-1';
const USER_ARN        = process.env.QS_USER_ARN        || 'arn:aws:quicksight:us-east-1:963753594188:user/default/SoporteItera/juan.castillo@iteraprocess.com';
const DASHBOARD_ID    = process.env.QS_DASHBOARD_ID    || 'sandbox-quicksuite-sales-dashboard';
const ALLOWED_DOMAINS = (process.env.QS_ALLOWED_DOMAINS || 'http://localhost:3001').split(',').map(d => d.trim());

const client = new QuickSightClient({ region: REGION });

const CORS = {
  'Access-Control-Allow-Origin': ALLOWED_DOMAINS[0],
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET,OPTIONS'
};

export const handler = async (event) => {
  // Preflight CORS (API Gateway lo puede manejar tambien, esto es fallback).
  if (event?.requestContext?.http?.method === 'OPTIONS' || event?.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS, body: '' };
  }

  try {
    const command = new GenerateEmbedUrlForRegisteredUserCommand({
      AwsAccountId: ACCOUNT_ID,
      UserArn: USER_ARN,
      ExperienceConfiguration: {
        Dashboard: { InitialDashboardId: DASHBOARD_ID }
      },
      AllowedDomains: ALLOWED_DOMAINS,
      SessionLifetimeInMinutes: 60
    });

    const { EmbedUrl } = await client.send(command);

    return {
      statusCode: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ embedUrl: EmbedUrl, dashboardId: DASHBOARD_ID })
    };
  } catch (error) {
    console.error('Error generando embed URL:', error);
    return {
      statusCode: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Error generando embed URL', error: String(error?.name), detail: String(error?.message) })
    };
  }
};
