/**
 * Wrapper Express para ejecutar el Lambda handler localmente.
 * Uso: node local.mjs  (expone el back en http://localhost:3001)
 * El front en localhost:3000 hace fetch a este servidor durante desarrollo.
 */
import express from 'express';
import { handler } from './handler.mjs';

const PORT = process.env.PORT || 3001;
const app  = express();

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/embed-url', async (req, res) => {
  // Simula el evento de API Gateway HTTP API (payload v2).
  const event = { requestContext: { http: { method: 'GET' } } };
  const result = await handler(event);
  res.status(result.statusCode)
     .set(result.headers)
     .send(result.body);
});

app.listen(PORT, () => {
  console.log(`Backend local en http://localhost:${PORT}/embed-url`);
});
