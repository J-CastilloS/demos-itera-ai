/**
 * Archivo de configuracion de entorno para el front estatico.
 * En local: apunta al backend Express (local.mjs).
 * En Amplify: este archivo se genera en build con la URL real de API Gateway
 *   via variable de entorno: API_BASE_URL=https://xxxx.execute-api.us-east-1.amazonaws.com/prod
 *
 * Amplify build command de ejemplo:
 *   echo "window.ENV={API_BASE_URL:'$API_BASE_URL'};" > public/env.js && cp -r public/ dist/
 */
window.ENV = {
  API_BASE_URL: 'https://wjnpf8t9td.execute-api.us-east-1.amazonaws.com'
};
