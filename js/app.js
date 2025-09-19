    const API_URL = "https://68bb0de484055bce63f104ba.mockapi.io/api/v1/Seguridad_IoT";

        const devicesTableBody = document.querySelector("#devicesTable tbody");
        const deviceForm = document.getElementById("deviceForm");
        const refreshBtn = document.getElementById("refreshBtn");

        // Funciones para reemplazar alert y confirm
        function showMessage(message) {
            const modalElement = document.getElementById('messageModal');
            const modalBody = modalElement.querySelector('.modal-body');
            modalBody.textContent = message;
            const modal = new bootstrap.Modal(modalElement);
            modal.show();
        }

        function showConfirm(message, callback) {
            const modalElement = document.getElementById('confirmModal');
            const modalBody = modalElement.querySelector('.modal-body');
            modalBody.textContent = message;
            const confirmBtn = document.getElementById('confirmButton');
            confirmBtn.onclick = () => {
                const modal = bootstrap.Modal.getInstance(modalElement);
                if (modal) modal.hide();
                callback(true);
            };
            const modal = new bootstrap.Modal(modalElement);
            modal.show();
        }

        // Cargar dispositivos maestros
        async function loadDevices() {
            try {
                const res = await fetch(`${API_URL}?sortBy=id&order=asc`);
                if (!res.ok) throw new Error("Error cargando dispositivos");
                const devices = (await res.json()).filter(dev => !dev.accion);

                renderDevicesTable(devices);
            } catch (err) {
                console.error(err);
                devicesTableBody.innerHTML = `<tr><td colspan="8">Error cargando dispositivos</td></tr>`;
            }
        }

        // Renderizar tabla
        function renderDevicesTable(devices) {
            devicesTableBody.innerHTML = "";
            if (!devices.length) {
                devicesTableBody.innerHTML = `<tr><td colspan="8">No hay dispositivos</td></tr>`;
                return;
            }

            devices.forEach(dev => {
                const fecha = dev.date ? new Date(dev.date).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' }) : '';
                const imagenHtml = dev.status_camara === 'Activo' && dev.imagen 
                    ? `<img src="${dev.imagen}" alt="Imagen de la cámara" style="width: 100px; height: auto;" class="img-fluid rounded shadow">` 
                    : '<span class="text-muted">No hay imagen</span>';

                devicesTableBody.insertAdjacentHTML('beforeend', `
                    <tr>
                        <td>${dev.id}</td>
                        <td>${escapeHtml(dev.name_camara)}</td>
                        <td>${escapeHtml(dev.name_puerta)}</td>
                        <td>
                            <span class="badge ${dev.status_camara === 'Activo' ? 'bg-success' : 'bg-danger'}">
                                ${dev.status_camara}
                            </span>
                            <button class="btn btn-sm btn-outline-secondary ms-1" onclick="toggleCamara(${dev.id}, '${dev.status_camara}')">Toggle</button>
                        </td>
                        <td>
                            <span class="badge ${dev.status_puerta === 'Abierta' ? 'bg-primary' : 'bg-secondary'}">
                                ${dev.status_puerta}
                            </span>
                            <button class="btn btn-sm btn-outline-secondary ms-1" onclick="togglePuerta(${dev.id}, '${dev.status_puerta}', '${dev.status_camara}')">Toggle</button>
                        </td>
                        <td>${fecha}</td>
                        <td>${imagenHtml}</td>
                        <td><button class="btn btn-sm btn-danger" onclick="deleteDevice(${dev.id})">Eliminar</button></td>
                    </tr>
                `);
            });
        }

        // Toggle cámara
        async function toggleCamara(id, currentStatus) {
            const newStatus = currentStatus === "Activo" ? "Inactivo" : "Activo";
            const maestro = { status_camara: newStatus, date: new Date().toISOString() };
            const historial = {
                ...maestro,
                deviceId: id,
                accion: `Cambio Cámara a ${newStatus}`,
                name_camara: "", name_puerta: ""
            };

            try {
                const resMaster = await fetch(`${API_URL}/${id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(maestro)
                });
                if (!resMaster.ok) throw new Error("No se pudo cambiar el estado de la cámara");

                const resHist = await fetch(API_URL, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(historial)
                });
                if (!resHist.ok) throw new Error("No se pudo crear el registro histórico de cámara");

                await loadDevices();
            } catch (err) {
                showMessage(err.message);
            }
        }

        // Toggle puerta
        async function togglePuerta(id, currentStatus, camaraStatus) {
            if (camaraStatus !== "Activo") {
                showMessage("La puerta solo puede cambiar si la cámara vinculada está Activa");
                return;
            }
            const newStatus = currentStatus === "Abierta" ? "Bloqueada" : "Abierta";
            const maestro = { status_puerta: newStatus, date: new Date().toISOString() };
            const historial = {
                ...maestro,
                deviceId: id,
                accion: `Cambio Puerta a ${newStatus}`,
                name_camara: "", name_puerta: ""
            };

            try {
                const resMaster = await fetch(`${API_URL}/${id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(maestro)
                });
                if (!resMaster.ok) throw new Error("No se pudo cambiar el estado de la puerta");

                const resHist = await fetch(API_URL, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(historial)
                });
                if (!resHist.ok) throw new Error("No se pudo crear el registro histórico de puerta");

                await loadDevices();
            } catch (err) {
                showMessage(err.message);
            }
        }

        // Eliminar dispositivo
        async function deleteDevice(id) {
            showConfirm("¿Deseas eliminar este dispositivo?", async (result) => {
                if (!result) return;
                try {
                    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
                    if (!res.ok) throw new Error("No se pudo eliminar el dispositivo");
                    await loadDevices();
                } catch (err) {
                    showMessage(err.message);
                }
            });
        }

        // Agregar nuevo dispositivo
        deviceForm.addEventListener("submit", async e => {
            e.preventDefault();
            const name_camara = document.getElementById("name_camara").value.trim();
            const name_puerta = document.getElementById("name_puerta").value.trim();
            const status_camara = document.getElementById("status_camara_field").value;
            const status_puerta = document.getElementById("status_puerta_field").value;

            if (!name_camara || !name_puerta) return showMessage("Completa todos los campos");

            const nuevo = {
                name_camara, name_puerta, status_camara, status_puerta,
                date: new Date().toISOString()
            };

            try {
                const res = await fetch(API_URL, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(nuevo)
                });
                if (!res.ok) throw new Error("No se pudo agregar el dispositivo");
                deviceForm.reset();
                await loadDevices();
            } catch (err) {
                showMessage(err.message);
            }
        });

        // Botón actualizar
        refreshBtn.addEventListener("click", loadDevices);

        // Escape HTML
        function escapeHtml(str) {
            if (!str && str !== 0) return '';
            return String(str)
                .replaceAll('&', '&amp;')
                .replaceAll('<', '&lt;')
                .replaceAll('>', '&gt;')
                .replaceAll('"', '&quot;')
                .replaceAll("'", '&#39;');
        }

        // Carga inicial
        loadDevices();