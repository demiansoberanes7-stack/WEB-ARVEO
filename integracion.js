// Lo guardado puede traer comillas o etiquetas: se muestra como texto.
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove]');
  if (button) window[button.dataset.remove](Number(button.dataset.index));
});

const badge = document.getElementById('conn-badge');
const statusMsg = document.getElementById('status-msg');
const configMsg = document.getElementById('config-msg');
const metaCrm = document.getElementById('meta-crm');
const metaHash = document.getElementById('meta-hash');
const metaInstances = document.getElementById('meta-instances');
const metaTotal = document.getElementById('meta-total');
const metaSync = document.getElementById('meta-sync');
const instancesList = document.getElementById('instances-list');
const crmUrlConfig = document.getElementById('crmUrlConfig');

async function loadStatus() {
  try {
    const res = await fetch('/api/integracion');
    const data = await res.json();
    badge.textContent = data.connected ? 'Conectado' : 'Desconectado';
    badge.classList.toggle('ok', Boolean(data.connected));
    metaCrm.textContent = data.crmUrl || '—';
    metaHash.textContent = data.maskedHash || '—';
    metaInstances.textContent = data.totalInstances ?? 0;
    metaTotal.textContent = data.totalItems ?? 0;
    metaSync.textContent = data.lastSync ? new Date(data.lastSync).toLocaleString('es-MX') : '—';
    if (data.crmUrl && !crmUrlConfig.value) crmUrlConfig.value = data.crmUrl;

    const leads = data.leads || {};
    document.getElementById('leads-status').textContent = [
      leads.waiting ? `${leads.waiting} solicitud(es) esperando al CRM. Se envían solas al conectarse.` : '',
      leads.rejected ? `${leads.rejected} solicitud(es) que el CRM no aceptó.` : ''
    ].filter(Boolean).join(' ');

    const insts = Array.isArray(data.instances) ? data.instances : [];
    instancesList.innerHTML = insts.map(i =>
      `<span class="instance-chip">${esc(i.name || i.id)}: ${i.total ?? 0} prop.</span>`
    ).join('');
  } catch {
    statusMsg.textContent = 'No se pudo consultar el estado de la integración.';
  }
}

document.getElementById('integracion-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  statusMsg.textContent = 'Validando clave, contraseña y sincronizando instancias...';
  const payload = {
    channelKey: document.getElementById('channelKey').value.trim(),
    channelPassword: document.getElementById('channelPassword').value.trim(),
    crmUrl: crmUrlConfig.value.trim()
  };
  const res = await fetch('/api/integracion/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  statusMsg.textContent = data.message || (res.ok ? 'Canal vinculado.' : 'Error al conectar.');
  loadStatus();
});

document.getElementById('config-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  configMsg.textContent = 'Guardando URL del CRM...';
  const res = await fetch('/api/integracion/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ crmUrl: crmUrlConfig.value.trim() })
  });
  const data = await res.json();
  configMsg.textContent = data.message || 'Configuración guardada.';
  loadStatus();
});

document.getElementById('sync-btn').addEventListener('click', async () => {
  statusMsg.textContent = 'Sincronizando inventario de todas las instancias...';
  const res = await fetch('/api/integracion/sync', { method: 'POST' });
  const data = await res.json();
  statusMsg.textContent = data.message || 'Sincronización completada.';
  loadStatus();
});

document.getElementById('disconnect-btn').addEventListener('click', async () => {
  const res = await fetch('/api/integracion/disconnect', { method: 'POST' });
  const data = await res.json();
  statusMsg.textContent = data.message || 'Canal desconectado.';
  loadStatus();
});

loadStatus();

const srvList = document.getElementById('srv-list');
const srvStatus = document.getElementById('srv-status');
let servicios = [];

function renderServicios() {
  srvList.innerHTML = servicios.map((s, idx) => `
    <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;background:#f8fafc">
      <div class="row">
        <div><label>Título</label><input data-idx="${idx}" data-key="titulo" value="${esc(s.titulo)}" placeholder="Ej. Comercialización"></div>
        <div><label>Costo</label><input data-idx="${idx}" data-key="costo" value="${esc(s.costo)}" placeholder="Ej. Desde $4,500 MXN"></div>
      </div>
      <label>Descripción</label>
      <textarea data-idx="${idx}" data-key="descripcion" rows="2" placeholder="Describe el servicio...">${esc(s.descripcion)}</textarea>
      <div class="row">
        <div><label>Fotografía (URL o ruta)</label><input data-idx="${idx}" data-key="foto" value="${esc(s.foto)}" placeholder="assets/preventa.png"></div>
        <div><label>Texto del CTA</label><input data-idx="${idx}" data-key="cta" value="${esc(s.cta)}" placeholder="Cotizar servicio ↗"></div>
      </div>
      <div class="row" style="align-items:end">
        <div><label>Vínculo de WhatsApp</label><input data-idx="${idx}" data-key="whatsapp" value="${esc(s.whatsapp)}" placeholder="https://wa.link/3eb1xh"></div>
        <div style="margin-bottom:16px"><button type="button" class="btn-danger" data-remove="removeSrv" data-index="${idx}">Eliminar</button></div>
      </div>
    </div>
  `).join('');

  srvList.querySelectorAll('input, textarea').forEach(el => {
    el.addEventListener('input', () => {
      servicios[Number(el.dataset.idx)][el.dataset.key] = el.value;
    });
  });
}

window.removeSrv = (idx) => {
  servicios.splice(idx, 1);
  renderServicios();
};

document.getElementById('add-srv-btn').addEventListener('click', () => {
  servicios.push({ id: `srv-${Date.now()}`, foto: 'assets/preventa.png', titulo: '', descripcion: '', costo: '', cta: 'Solicitar información ↗', whatsapp: 'https://wa.link/3eb1xh' });
  renderServicios();
});

document.getElementById('save-srv-btn').addEventListener('click', async () => {
  srvStatus.textContent = 'Guardando catálogo...';
  const res = await fetch('/api/servicios', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ servicios })
  });
  const data = await res.json();
  srvStatus.textContent = data.message || 'Catálogo guardado.';
});

fetch('/api/servicios').then(r => r.json()).then(d => { servicios = d.data || []; renderServicios(); }).catch(() => {});

// Redes Sociales
const redesList = document.getElementById('redes-list');
const redesStatus = document.getElementById('redes-status');
const defaultRedes = [
  { id: 'red-1', nombre: 'Instagram', url: 'https://www.instagram.com/grupoeleva.mx/' },
  { id: 'red-2', nombre: 'Facebook', url: 'https://www.facebook.com/gpoeleva' },
  { id: 'red-3', nombre: 'YouTube', url: '' },
  { id: 'red-4', nombre: 'Podcast', url: '' },
  { id: 'red-5', nombre: 'Google Business', url: '' }
];
let redes = [];

function renderRedes() {
  redesList.innerHTML = redes.map((r, idx) => `
    <div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;background:#f8fafc;display:grid;grid-template-columns:1fr 1.6fr auto;gap:12px;align-items:end">
      <div>
        <label>Nombre de la red</label>
        <input style="margin-bottom:0" data-ridx="${idx}" data-rkey="nombre" value="${esc(r.nombre)}" placeholder="Ej. Podcast, Instagram, YouTube...">
      </div>
      <div>
        <label>URL (si está vacía se oculta)</label>
        <input style="margin-bottom:0" data-ridx="${idx}" data-rkey="url" type="url" value="${esc(r.url)}" placeholder="https://...">
      </div>
      <button type="button" class="btn-danger" data-remove="removeRed" data-index="${idx}">Eliminar</button>
    </div>
  `).join('');

  redesList.querySelectorAll('input').forEach(el => {
    el.addEventListener('input', () => {
      redes[Number(el.dataset.ridx)][el.dataset.rkey] = el.value;
    });
  });
}

window.removeRed = (idx) => {
  redes.splice(idx, 1);
  renderRedes();
};

document.getElementById('add-red-btn').addEventListener('click', () => {
  redes.push({ id: `red-${Date.now()}`, nombre: '', url: '' });
  renderRedes();
});

document.getElementById('save-redes-btn').addEventListener('click', async () => {
  redesStatus.textContent = 'Guardando redes sociales...';
  localStorage.setItem('arveo_redes', JSON.stringify(redes));
  try {
    const res = await fetch('/api/redes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ redes })
    });
    const data = await res.json();
    redesStatus.textContent = data.message || 'Redes guardadas.';
  } catch {
    redesStatus.textContent = 'No se guardó: el servidor no está disponible.';
  }
});

(async () => {
  try {
    const res = await fetch('/api/redes');
    if (res.ok) {
      const d = await res.json();
      redes = Array.isArray(d.data) ? d.data : defaultRedes;
    } else {
      throw new Error();
    }
  } catch {
    const saved = localStorage.getItem('arveo_redes');
    redes = saved ? JSON.parse(saved) : defaultRedes;
  }
  renderRedes();
})();

// Asesores / Respaldo
const aseList = document.getElementById('ase-list');
const aseStatus = document.getElementById('ase-status');
const defaultAsesores = [
  {
    id: 'ase-1',
    nombre: 'Carlos Mendoza',
    cargo: 'Asesor Patrimonial Senior',
    foto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&q=80',
    texto: '"El nuevo sitio web inmobiliario nos permitió mostrar nuestros desarrollos con recorridos claros y captar prospectos calificados desde el primer mes."'
  },
  {
    id: 'ase-2',
    nombre: 'Sofía Ramírez',
    cargo: 'Especialista en Preventas',
    foto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80',
    texto: '"Transformaron nuestra presencia digital. Nuestro catálogo de propiedades ahora carga rápido, se ve increíble en móvil y genera citas directas todos los días."'
  },
  {
    id: 'ase-3',
    nombre: 'Miguel Torres',
    cargo: 'Director de Inversiones',
    foto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
    texto: '"Lanzamos el portal web de nuestro nuevo residencial en tiempo récord. La integración con mapas, fichas técnicas y WhatsApp multiplicó nuestras ventas."'
  }
];
let asesores = [];

function renderAsesores() {
  aseList.innerHTML = asesores.map((a, idx) => `
    <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;background:#f8fafc">
      <div class="row">
        <div><label>Nombre del asesor</label><input data-aidx="${idx}" data-akey="nombre" value="${esc(a.nombre)}" placeholder="Ej. Carlos Mendoza"></div>
        <div><label>Cargo / Especialidad</label><input data-aidx="${idx}" data-akey="cargo" value="${esc(a.cargo)}" placeholder="Ej. Asesor Patrimonial"></div>
      </div>
      <label>Texto / Mensaje del asesor</label>
      <textarea data-aidx="${idx}" data-akey="texto" rows="3" placeholder="Escribe la reseña o presentación del asesor...">${esc(a.texto)}</textarea>
      <div class="row" style="align-items:end">
        <div><label>Foto (URL o ruta en assets/)</label><input style="margin-bottom:0" data-aidx="${idx}" data-akey="foto" value="${esc(a.foto)}" placeholder="assets/hero-person.png o https://..."></div>
        <div><button type="button" class="btn-danger" data-remove="removeAsesor" data-index="${idx}">Eliminar plantilla</button></div>
      </div>
    </div>
  `).join('');

  aseList.querySelectorAll('input, textarea').forEach(el => {
    el.addEventListener('input', () => {
      asesores[Number(el.dataset.aidx)][el.dataset.akey] = el.value;
    });
  });
}

window.removeAsesor = (idx) => {
  asesores.splice(idx, 1);
  renderAsesores();
};

document.getElementById('add-ase-btn').addEventListener('click', () => {
  asesores.push({ id: `ase-${Date.now()}`, nombre: '', cargo: '', foto: 'assets/hero-person.png', texto: '' });
  renderAsesores();
});

document.getElementById('save-ase-btn').addEventListener('click', async () => {
  aseStatus.textContent = 'Guardando asesores...';
  localStorage.setItem('arveo_asesores', JSON.stringify(asesores));
  try {
    const res = await fetch('/api/asesores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ asesores })
    });
    const data = await res.json();
    aseStatus.textContent = data.message || 'Asesores guardados.';
  } catch {
    aseStatus.textContent = 'No se guardó: el servidor no está disponible.';
  }
});

(async () => {
  try {
    const res = await fetch('/api/asesores');
    if (res.ok) {
      const d = await res.json();
      asesores = Array.isArray(d.data) && d.data.length ? d.data : defaultAsesores;
    } else {
      throw new Error();
    }
  } catch {
    const saved = localStorage.getItem('arveo_asesores');
    asesores = saved ? JSON.parse(saved) : defaultAsesores;
  }
  renderAsesores();
})();
