const API_URL = "https://68bb0de484055bce63f104ba.mockapi.io/api/v1/Seguridad_IoT";
const historyTableBody = document.querySelector("#historyTable tbody");
const statusGraphics = document.getElementById("statusGraphics");

// Función para cargar datos cada 2 segundos
async function loadMonitorData() {
  try {
    const res = await fetch(`${API_URL}?sortBy=date&order=desc&limit=50`);
    if (!res.ok) throw new Error('Error cargando datos de MockAPI');
    const all = await res.json();

    // --- Tabla de últimos 10 registros (historial) ---
    const history = all.filter(it => it.accion).slice(0, 10); // solo registros con 'accion'
    renderHistoryTable(history);

    // --- Status gráfico solo dispositivos maestros ---
    const masters = all.filter(it => !it.accion); // registros maestros
    renderGraphics(masters);

  } catch (err) {
    console.error('Error monitor:', err);
    historyTableBody.innerHTML = `<tr><td colspan="6">Error cargando historial</td></tr>`;
    statusGraphics.innerHTML = `<div class="col-12 text-center text-muted">Error mostrando dispositivos</div>`;
  }
}

// Render de la tabla de historial
function renderHistoryTable(history) {
  historyTableBody.innerHTML = '';
  if (!history.length) {
    historyTableBody.innerHTML = `<tr><td colspan="6">Sin registros</td></tr>`;
    return;
  }

  history.forEach(reg => {
    const fecha = reg.date ? new Date(reg.date).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' }) : '';
    const dispId = reg.deviceId || reg.id;
    historyTableBody.insertAdjacentHTML('beforeend', `
      <tr>
        <td>${fecha}</td>
        <td>${dispId}</td>
        <td>${escapeHtml(reg.name_camara || '')}</td>
        <td><span class="badge ${reg.status_camara === 'Activo' ? 'bg-success' : 'bg-danger'}">${reg.status_camara}</span></td>
        <td>${escapeHtml(reg.name_puerta || '')}</td>
        <td><span class="badge ${reg.status_puerta === 'Abierta' ? 'bg-primary' : 'bg-secondary'}">${reg.status_puerta}</span></td>
      </tr>
    `);
  });
}

// Render de los status gráficos (solo dispositivos maestros)
function renderGraphics(devices) {
  statusGraphics.innerHTML = '';
  if (!devices.length) {
    statusGraphics.innerHTML = `<div class="col-12 text-center text-muted">Sin dispositivos</div>`;
    return;
  }

  devices.forEach(dev => {
    const camIconClass = dev.status_camara === "Activo" ? "bi-camera-video-fill text-success" : "bi-camera-video-off text-danger";
    const doorIconClass = dev.status_puerta === "Abierta" ? "bi-door-open-fill text-primary" : "bi-door-closed-fill text-secondary";

    statusGraphics.insertAdjacentHTML('beforeend', `
      <div class="col-6">
        <div class="border rounded p-3 text-center shadow-sm">
          <h6>${escapeHtml(dev.name_camara)}</h6>
          <div class="status-icon mb-2"><i class="bi ${camIconClass}"></i></div>
          <p class="mb-1"><small>Cámara: ${dev.status_camara}</small></p>
          <div class="status-icon mb-2"><i class="bi ${doorIconClass}"></i></div>
          <p class="mb-0"><small>Puerta: ${dev.status_puerta}</small></p>
          <p class="mt-2 small text-muted">${dev.date ? new Date(dev.date).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' }) : ''}</p>
        </div>
      </div>
    `);
  });
}

// Escape HTML básico
function escapeHtml(str) {
  if (!str && str !== 0) return '';
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Polling cada 2 segundos
setInterval(loadMonitorData, 2000);
loadMonitorData();
