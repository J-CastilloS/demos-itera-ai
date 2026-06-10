/**
 * Front estático — se conecta al backend (Lambda/API Gateway o local.mjs)
 * para obtener la embed URL firmada de QuickSight.
 *
 * API_BASE_URL se inyecta en tiempo de build (Amplify env var) o se usa
 * la URL de desarrollo local por defecto.
 *
 * Estrategia de precarga: la embed URL se solicita al cargar la página
 * para eliminar la latencia del cold start de Lambda al hacer click.
 */
const API_BASE_URL = window.ENV?.API_BASE_URL || 'http://localhost:3001';

const loadBtn     = document.getElementById('load-btn');
const statusEl    = document.getElementById('status');
const container   = document.getElementById('dashboard-container');
const placeholder = document.getElementById('placeholder');

function setStatus(msg) { statusEl.textContent = msg; }

// Promesa que se inicia inmediatamente al cargar la página.
// Resuelve con { embedUrl, dashboardId } o rechaza con un Error.
const embedUrlPromise = fetch(`${API_BASE_URL}/embed-url`)
  .then(res => res.json().then(data => {
    if (!res.ok) throw new Error(data.error ? `${data.error}: ${data.detail}` : 'Error desconocido');
    return data;
  }));

async function loadDashboard() {
  loadBtn.disabled = true;
  setStatus('Cargando dashboard...');

  try {
    // Si la precarga ya terminó, esto resuelve inmediatamente.
    // Si aún está en vuelo, espera el resultado sin lanzar una segunda petición.
    const data = await embedUrlPromise;

    setStatus(`Embebiendo dashboard "${data.dashboardId}"...`);
    if (placeholder) placeholder.remove();

    const { createEmbeddingContext } = window.QuickSightEmbedding;
    const ctx = await createEmbeddingContext();
    await ctx.embedDashboard({ url: data.embedUrl, container, height: '640px', width: '100%' });

    setStatus(`Dashboard "${data.dashboardId}" embebido correctamente.`);
  } catch (err) {
    console.error(err);
    setStatus(`Error: ${err.message}`);
    loadBtn.disabled = false;
  }
}

loadBtn.addEventListener('click', loadDashboard);
