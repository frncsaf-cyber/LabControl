// ---------- Utilidades ----------
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const badge = (s) => `<span class="badge ${esc(s)}">${esc(s)}</span>`;
const fmt = (d) => (d ? String(d).replace('T', ' ').slice(0, 16) : 'â€”');

let token = localStorage.getItem('lc_token');
let user = JSON.parse(localStorage.getItem('lc_user') || 'null');
let currentView = null;

function toast(msg, isError) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast' + (isError ? ' error' : '');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.add('hidden'), 3500);
}

async function api(method, url, body) {
  const res = await fetch('/api' + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { logout(); throw new Error('Tu sesiÃ³n expirÃ³, inicia sesiÃ³n otra vez'); }
  if (!res.ok) throw new Error(data.error || 'Error en la peticiÃ³n');
  return data;
}

// Ejecuta una acciÃ³n mostrando el error en un aviso
async function run(fn, okMsg) {
  try { await fn(); if (okMsg) toast(okMsg); } catch (e) { toast(e.message, true); }
}

function modal(title, bodyHtml, onSubmit) {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<form class="card modal"><h3>${esc(title)}</h3>${bodyHtml}
    <div class="row-actions"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Aceptar</button></div></form>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.querySelector('[data-x]').onclick = close;
  bg.addEventListener('mousedown', (e) => { if (e.target === bg) close(); });
  bg.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    try { await onSubmit(data); close(); } catch (err) { toast(err.message, true); }
  };
}

// ---------- Acceso ----------
document.querySelectorAll('[data-auth]').forEach((b) => b.onclick = () => {
  document.querySelectorAll('[data-auth]').forEach((x) => x.classList.toggle('active', x === b));
  $('#login-form').classList.toggle('hidden', b.dataset.auth !== 'login');
  $('#register-form').classList.toggle('hidden', b.dataset.auth !== 'register');
  $('#auth-msg').textContent = '';
  $('#auth-msg').style.color = 'var(--bad)';
});

$('#login-form').onsubmit = async (e) => {
  e.preventDefault();
  $('#auth-msg').style.color = 'var(--bad)';
  $('#auth-msg').textContent = '';
  const f = Object.fromEntries(new FormData(e.target));
  try {
    const r = await api('POST', '/auth/login', f);
    token = r.token; user = r.user;
    localStorage.setItem('lc_token', token);
    localStorage.setItem('lc_user', JSON.stringify(user));
    start();
  } catch (err) { $('#auth-msg').textContent = err.message; }
};

$('#register-form').onsubmit = async (e) => {
  e.preventDefault();
  $('#auth-msg').style.color = 'var(--bad)';
  $('#auth-msg').textContent = '';
  const f = Object.fromEntries(new FormData(e.target));
  try {
    await api('POST', '/auth/register', f);
    e.target.reset();
    document.querySelector('[data-auth="login"]').click();
    const emailInput = $('#login-form input[name="email"]');
    if (emailInput) emailInput.value = f.email || '';
    $('#auth-msg').style.color = 'var(--ok)';
    $('#auth-msg').textContent = 'Cuenta creada. Ahora inicia sesión con tu correo y contraseña.';
  } catch (err) { $('#auth-msg').style.color = 'var(--bad)'; $('#auth-msg').textContent = err.message; }
};
function logout() {
  token = null; user = null;
  localStorage.removeItem('lc_token');
  localStorage.removeItem('lc_user');
  start();
}
$('#logout').onclick = logout;

// ---------- NavegaciÃ³n por rol ----------
const MENUS = {
  ALUMNO: [['catalog', 'CatÃ¡logo'], ['loans', 'Mis solicitudes']],
  DOCENTE: [['catalog', 'CatÃ¡logo'], ['loans', 'Solicitudes'], ['history', 'Historial'], ['reports', 'Reportes']],
  ENCARGADO: [['loans', 'Entregas y devoluciones'], ['catalog', 'CatÃ¡logo'], ['history', 'Historial'], ['reports', 'Reportes']],
  ADMIN: [['catalog', 'Equipos'], ['loans', 'PrÃ©stamos'], ['users', 'Usuarios'], ['history', 'Historial'], ['reports', 'Reportes']],
};
const VIEWS = { catalog: viewCatalog, loans: viewLoans, users: viewUsers, history: viewHistory, reports: viewReports };

function start() {
  const logged = !!(token && user);
  $('#auth-view').classList.toggle('hidden', logged);
  $('#app-view').classList.toggle('hidden', !logged);
  if (!logged) return;
  $('#who').textContent = `${user.name} Â· ${user.role}`;
  const menu = MENUS[user.role];
  $('#nav').innerHTML = menu.map(([k, label]) => `<button data-v="${k}">${label}</button>`).join('');
  $('#nav').querySelectorAll('button').forEach((b) => (b.onclick = () => show(b.dataset.v)));
  show(menu[0][0]);
}

function show(view) {
  currentView = view;
  $('#nav').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.v === view));
  $('#main').innerHTML = '<p class="muted">Cargandoâ€¦</p>';
  run(() => VIEWS[view]());
}

// ---------- CatÃ¡logo / equipos ----------
async function viewCatalog() {
  const eq = await api('GET', '/equipment');
  const cats = [...new Set(eq.map((e) => e.category))];
  const canRequest = ['ALUMNO', 'DOCENTE'].includes(user.role);
  const isAdmin = user.role === 'ADMIN';

  $('#main').innerHTML = `
    <h2>${isAdmin ? 'Equipos' : 'CatÃ¡logo de equipos'}</h2>
    <div class="toolbar">
      <input id="f-q" placeholder="Buscar por nombre o cÃ³digo" />
      <select id="f-cat"><option value="">Todas las categorÃ­as</option>${cats.map((c) => `<option>${esc(c)}</option>`).join('')}</select>
      <select id="f-st"><option value="">Todos los estados</option>
        ${['DISPONIBLE', 'RESERVADO', 'PRESTADO', 'DANADO', 'BAJA'].map((s) => `<option>${s}</option>`).join('')}</select>
      ${isAdmin ? '<button id="new-eq" class="btn primary">+ Nuevo equipo</button>' : ''}
    </div>
    <div class="table-wrap"><table><thead><tr><th>CÃ³digo</th><th>Equipo</th><th>CategorÃ­a</th><th>Estado</th><th></th></tr></thead>
    <tbody id="eq-body"></tbody></table></div>`;

  const draw = () => {
    const q = $('#f-q').value.toLowerCase(), c = $('#f-cat').value, s = $('#f-st').value;
    const rows = eq.filter((e) => (!q || (e.name + e.code).toLowerCase().includes(q)) && (!c || e.category === c) && (!s || e.status === s));
    $('#eq-body').innerHTML = rows.map((e) => `<tr>
      <td>${esc(e.code)}</td><td><strong>${esc(e.name)}</strong><br><small class="muted">${esc(e.description || '')}</small></td>
      <td>${esc(e.category)}</td><td>${badge(e.status)}</td>
      <td><div class="row-actions">
        ${canRequest && e.status === 'DISPONIBLE' ? `<button class="btn small primary" data-req="${e.id}">Solicitar</button>` : ''}
        ${isAdmin && e.status === 'DANADO' ? `<button class="btn small ok" data-fix="${e.id}">Marcar reparado</button>` : ''}
        ${isAdmin && e.status === 'DISPONIBLE' ? `<button class="btn small bad" data-baja="${e.id}">Dar de baja</button>` : ''}
      </div></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Sin resultados</td></tr>';
    document.querySelectorAll('[data-req]').forEach((b) => (b.onclick = () => requestLoan(eq.find((x) => x.id == b.dataset.req))));
    document.querySelectorAll('[data-fix]').forEach((b) => (b.onclick = () => run(async () => { await api('PATCH', `/equipment/${b.dataset.fix}`, { status: 'DISPONIBLE' }); show('catalog'); }, 'Equipo marcado como disponible')));
    document.querySelectorAll('[data-baja]').forEach((b) => (b.onclick = () => confirm('Â¿Dar de baja este equipo?') && run(async () => { await api('PATCH', `/equipment/${b.dataset.baja}`, { status: 'BAJA' }); show('catalog'); }, 'Equipo dado de baja')));
  };
  ['f-q', 'f-cat', 'f-st'].forEach((id) => ($('#' + id).oninput = draw));
  draw();

  if (isAdmin) {
    $('#new-eq').onclick = () => modal('Nuevo equipo',
      `<label>Nombre <input name="name" required></label><label>CategorÃ­a <input name="category" placeholder="Laptop, Proyector, Cableâ€¦" required></label>
       <label>CÃ³digo <input name="code" required></label><label>DescripciÃ³n <input name="description"></label>`,
      async (d) => { await api('POST', '/equipment', d); toast('Equipo creado'); show('catalog'); });
  }
}

function requestLoan(e) {
  const today = new Date().toISOString().slice(0, 10);
  const max = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  modal(`Solicitar: ${e.name}`,
    `<label>Motivo del prÃ©stamo <textarea name="reason" required></textarea></label>
     <label>Fecha de devoluciÃ³n (mÃ¡x. 7 dÃ­as) <input type="date" name="dueDate" min="${today}" max="${max}" required></label>`,
    async (d) => { await api('POST', '/loans', { ...d, equipmentId: e.id }); toast('Solicitud enviada'); show(user.role === 'ALUMNO' ? 'loans' : 'catalog'); });
}

// ---------- PrÃ©stamos ----------
async function viewLoans() {
  const loans = await api('GET', '/loans');
  const title = { ALUMNO: 'Mis solicitudes', DOCENTE: 'Solicitudes de prÃ©stamo', ENCARGADO: 'Entregas y devoluciones', ADMIN: 'PrÃ©stamos' }[user.role];
  const pendingHint = user.role === 'DOCENTE' ? loans.filter((l) => l.status === 'PENDIENTE').length : 0;
  $('#main').innerHTML = `<h2>${title}</h2>
    ${pendingHint ? `<p class="muted">Tienes ${pendingHint} solicitud(es) pendiente(s) de autorizar.</p>` : ''}
    <div class="table-wrap"><table><thead><tr><th>#</th><th>Equipo</th><th>Solicitante</th><th>Motivo</th><th>Devolver el</th><th>Estado</th><th></th></tr></thead>
    <tbody>${loans.map((l) => `<tr>
      <td>${l.id}</td><td>${esc(l.equipment_name)}<br><small class="muted">${esc(l.equipment_code)}</small></td>
      <td>${esc(l.requester_name)}</td><td>${esc(l.reason)}${l.notes ? `<br><small class="muted">Nota: ${esc(l.notes)}</small>` : ''}</td>
      <td>${esc(l.due_date)}</td>
      <td>${badge(l.status)} ${l.overdue ? '<span class="badge overdue">VENCIDO</span>' : ''}${l.return_damaged ? ' <span class="badge DANADO">CON DAÃ‘O</span>' : ''}</td>
      <td><div class="row-actions">${loanActions(l)}</div></td></tr>`).join('') || '<tr><td colspan="7" class="muted">No hay prÃ©stamos</td></tr>'}
    </tbody></table></div>`;

  const act = (sel, fn, msg) => document.querySelectorAll(sel).forEach((b) => (b.onclick = () => run(async () => { await fn(b.dataset.id); show('loans'); }, msg)));
  act('[data-auth-l]', (id) => api('POST', `/loans/${id}/authorize`), 'Solicitud autorizada');
  act('[data-cancel]', (id) => api('POST', `/loans/${id}/cancel`), 'Solicitud cancelada');
  act('[data-deliver]', (id) => api('POST', `/loans/${id}/deliver`), 'Equipo entregado');
  document.querySelectorAll('[data-reject]').forEach((b) => (b.onclick = () => modal('Rechazar solicitud',
    '<label>Motivo (opcional) <textarea name="notes"></textarea></label>',
    async (d) => { await api('POST', `/loans/${b.dataset.id}/reject`, d); toast('Solicitud rechazada'); show('loans'); })));
  document.querySelectorAll('[data-return]').forEach((b) => (b.onclick = () => modal('Recibir equipo',
    `<label><input type="checkbox" name="damaged" style="width:auto"> El equipo regresÃ³ daÃ±ado</label>
     <label>Notas (obligatorias si hay daÃ±o) <textarea name="notes"></textarea></label>`,
    async (d) => { await api('POST', `/loans/${b.dataset.id}/return`, { damaged: d.damaged === 'on', notes: d.notes }); toast('DevoluciÃ³n registrada'); show('loans'); })));
}

function loanActions(l) {
  const r = user.role, b = [];
  const mine = l.requester_id === user.id;
  if (['DOCENTE', 'ADMIN'].includes(r) && l.status === 'PENDIENTE' && !mine) {
    b.push(`<button class="btn small ok" data-auth-l data-id="${l.id}">Autorizar</button>`, `<button class="btn small bad" data-reject data-id="${l.id}">Rechazar</button>`);
  }
  if (['ENCARGADO', 'ADMIN'].includes(r) && l.status === 'AUTORIZADO') b.push(`<button class="btn small primary" data-deliver data-id="${l.id}">Entregar</button>`);
  if (['ENCARGADO', 'ADMIN'].includes(r) && l.status === 'ENTREGADO') b.push(`<button class="btn small primary" data-return data-id="${l.id}">Recibir</button>`);
  if ((mine || r === 'ADMIN') && ['PENDIENTE', 'AUTORIZADO'].includes(l.status)) b.push(`<button class="btn small" data-cancel data-id="${l.id}">Cancelar</button>`);
  return b.join('');
}

// ---------- Usuarios (admin) ----------
async function viewUsers() {
  const users = await api('GET', '/users');
  $('#main').innerHTML = `<h2>Usuarios</h2>
    <div class="toolbar"><button id="new-user" class="btn primary">+ Nuevo usuario</button></div>
    <div class="table-wrap"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Activo</th><th></th></tr></thead>
    <tbody>${users.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td>
      <td>${u.id === user.id ? esc(u.role) : `<select data-role="${u.id}">${['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN'].map((r) => `<option ${r === u.role ? 'selected' : ''}>${r}</option>`).join('')}</select>`}</td>
      <td>${u.active ? 'SÃ­' : 'No'}</td>
      <td>${u.id === user.id ? '' : `<button class="btn small" data-toggle="${u.id}" data-active="${u.active}">${u.active ? 'Desactivar' : 'Activar'}</button>`}</td></tr>`).join('')}
    </tbody></table></div>`;
  document.querySelectorAll('[data-role]').forEach((s) => (s.onchange = () => run(async () => { await api('PATCH', `/users/${s.dataset.role}`, { role: s.value }); }, 'Rol actualizado')));
  document.querySelectorAll('[data-toggle]').forEach((b) => (b.onclick = () => run(async () => { await api('PATCH', `/users/${b.dataset.toggle}`, { active: b.dataset.active !== '1' }); show('users'); }, 'Usuario actualizado')));
  $('#new-user').onclick = () => modal('Nuevo usuario',
    `<label>Nombre <input name="name" required></label><label>Correo <input type="email" name="email" required></label>
     <label>ContraseÃ±a <input type="password" name="password" minlength="6" required></label>
     <label>Rol <select name="role">${['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN'].map((r) => `<option>${r}</option>`).join('')}</select></label>`,
    async (d) => { await api('POST', '/users', d); toast('Usuario creado'); show('users'); });
}

// ---------- Historial ----------
async function viewHistory() {
  const mv = await api('GET', '/movements');
  $('#main').innerHTML = `<h2>Historial de movimientos</h2>
    <div class="table-wrap"><table><thead><tr><th>Fecha (UTC)</th><th>AcciÃ³n</th><th>Equipo</th><th>Usuario</th><th>Detalle</th></tr></thead>
    <tbody>${mv.map((m) => `<tr><td>${fmt(m.created_at)}</td><td>${esc(m.action)}</td>
      <td>${m.equipment_code ? esc(m.equipment_code + ' Â· ' + m.equipment_name) : 'â€”'}</td><td>${esc(m.user_name)}</td><td>${esc(m.detail || '')}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Sin movimientos</td></tr>'}
    </tbody></table></div>`;
}

// ---------- Reportes ----------
async function viewReports() {
  const r = await api('GET', '/reports/summary');
  const stat = (label, n) => `<div class="card stat"><div class="n">${n ?? 0}</div><div class="muted">${label}</div></div>`;
  const eq = (k) => r.equipment[k] || 0;
  const total = Object.values(r.equipment).reduce((a, b) => a + b, 0);
  $('#main').innerHTML = `<h2>Indicadores</h2>
    <div class="grid">${stat('Equipos registrados', total)}${stat('Disponibles', eq('DISPONIBLE'))}${stat('Prestados', eq('PRESTADO'))}
      ${stat('Reservados', eq('RESERVADO'))}${stat('DaÃ±ados', eq('DANADO'))}${stat('PrÃ©stamos vencidos', r.overdue)}</div>
    <h2 style="margin-top:24px">PrÃ©stamos por estado</h2>
    <div class="grid">${['PENDIENTE', 'AUTORIZADO', 'ENTREGADO', 'DEVUELTO', 'RECHAZADO', 'CANCELADO'].map((s) => stat(s, r.loans[s])).join('')}</div>
    <h2 style="margin-top:24px">Equipos mÃ¡s solicitados</h2>
    <div class="table-wrap"><table><thead><tr><th>CÃ³digo</th><th>Equipo</th><th>PrÃ©stamos</th></tr></thead>
    <tbody>${r.topEquipment.map((e) => `<tr><td>${esc(e.code)}</td><td>${esc(e.name)}</td><td>${e.prestamos}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">AÃºn no hay prÃ©stamos</td></tr>'}</tbody></table></div>`;
}

start();

