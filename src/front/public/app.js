/**
 * Front estático — se conecta al backend (Lambda/API Gateway o local.mjs)
 * para obtener la embed URL firmada de QuickSight.
 *
 * API_BASE_URL se inyecta en tiempo de build (Amplify env var) o se usa
 * la URL de desarrollo local por defecto.
 */
const API_BASE_URL = window.ENV?.API_BASE_URL || 'http://localhost:3001';

const loadBtn     = document.getElementById('load-btn');
const statusEl    = document.getElementById('status');
const container   = document.getElementById('dashboard-container');
const placeholder = document.getElementById('placeholder');

function setStatus(msg) { statusEl.textContent = msg; }

async function loadDashboard() {
  loadBtn.disabled = true;
  setStatus('Solicitando URL embebida al backend...');

  try {
    const res  = await fetch(`${API_BASE_URL}/embed-url`);
    const data = await res.json();

    if (!res.ok) throw new Error(data.error ? `${data.error}: ${data.detail}` : 'Error desconocido');

    setStatus(`URL generada para "${data.dashboardId}". Embebiendo...`);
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
