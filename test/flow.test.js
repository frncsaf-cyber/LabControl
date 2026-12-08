const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mysql = require('mysql2/promise');

// Usa las credenciales de tu .env, pero con una base de datos temporal para no tocar la real
require('dotenv').config();
const TEST_DB = `labcontrol_test_${Date.now()}`;
process.env.DB_NAME = TEST_DB;
process.env.JWT_SECRET = 'test-secret';

const bcrypt = require('bcryptjs');
const db = require('../src/db');
const app = require('../src/app');

let server, base;
const tokens = {};

const future = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

async function api(method, url, body, token) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}

before(async () => {
  await db.init();
  const seedUsers = [['Admin', 'admin@t.com', 'ADMIN'], ['Docente', 'doc@t.com', 'DOCENTE'],
    ['Encargado', 'enc@t.com', 'ENCARGADO'], ['Alumno', 'alu@t.com', 'ALUMNO'], ['Alumno2', 'alu2@t.com', 'ALUMNO']];
  for (const [n, e, r] of seedUsers) {
    await db.query('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)', [n, e, bcrypt.hashSync('pass123', 10), r]);
  }
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
  for (const [k, email] of Object.entries({ admin: 'admin@t.com', docente: 'doc@t.com', encargado: 'enc@t.com', alumno: 'alu@t.com', alumno2: 'alu2@t.com' })) {
    const r = await api('POST', '/auth/login', { email, password: 'pass123' });
    tokens[k] = r.data.token;
  }
});

after(async () => {
  server.close();
  await db.close();
  // Borra la base de datos temporal
  const c = await mysql.createConnection({ host: db.config.host, port: db.config.port, user: db.config.user, password: db.config.password, allowPublicKeyRetrieval: true });
  await c.query(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
  await c.end();
});

test('login incorrecto devuelve 401 y sin token se bloquea', async () => {
  assert.equal((await api('POST', '/auth/login', { email: 'alu@t.com', password: 'mal' })).status, 401);
  assert.equal((await api('GET', '/equipment')).status, 401);
});

test('registro público crea solo alumnos', async () => {
  const r = await api('POST', '/auth/register', { name: 'Nuevo', email: 'nuevo@t.com', password: 'abc123', role: 'ADMIN' });
  assert.equal(r.status, 201);
  assert.equal(r.data.role, 'ALUMNO');
  assert.equal((await api('POST', '/auth/register', { name: 'Nuevo', email: 'nuevo@t.com', password: 'abc123' })).status, 409);
});

let eqId, loanId;

test('solo el admin puede crear equipos', async () => {
  const body = { name: 'Laptop Test', category: 'Laptop', code: 'LAP-T1' };
  assert.equal((await api('POST', '/equipment', body, tokens.alumno)).status, 403);
  const r = await api('POST', '/equipment', body, tokens.admin);
  assert.equal(r.status, 201);
  eqId = r.data.id;
  assert.equal((await api('POST', '/equipment', body, tokens.admin)).status, 409); // código repetido
});

test('flujo completo: solicitar, autorizar, entregar, devolver', async () => {
  // Solicitar
  let r = await api('POST', '/loans', { equipmentId: eqId, reason: 'Clase de redes', dueDate: future(3) }, tokens.alumno);
  assert.equal(r.status, 201);
  assert.equal(r.data.status, 'PENDIENTE');
  loanId = r.data.id;

  // Permisos: el alumno no puede autorizar, el encargado no puede autorizar
  assert.equal((await api('POST', `/loans/${loanId}/authorize`, null, tokens.alumno)).status, 403);
  assert.equal((await api('POST', `/loans/${loanId}/authorize`, null, tokens.encargado)).status, 403);
  // No se puede entregar sin autorización
  assert.equal((await api('POST', `/loans/${loanId}/deliver`, null, tokens.encargado)).status, 409);

  // Autorizar (docente)
  r = await api('POST', `/loans/${loanId}/authorize`, null, tokens.docente);
  assert.equal(r.status, 200);
  assert.equal(r.data.status, 'AUTORIZADO');
  let eq = (await api('GET', '/equipment', null, tokens.alumno)).data.find((e) => e.id === eqId);
  assert.equal(eq.status, 'RESERVADO');

  // Otro alumno ya no puede pedir el equipo reservado
  r = await api('POST', '/loans', { equipmentId: eqId, reason: 'x', dueDate: future(1) }, tokens.alumno2);
  assert.equal(r.status, 409);

  // Entregar (encargado)
  r = await api('POST', `/loans/${loanId}/deliver`, null, tokens.encargado);
  assert.equal(r.data.status, 'ENTREGADO');
  eq = (await api('GET', '/equipment', null, tokens.alumno)).data.find((e) => e.id === eqId);
  assert.equal(eq.status, 'PRESTADO');

  // Devolver sin daños
  r = await api('POST', `/loans/${loanId}/return`, { damaged: false }, tokens.encargado);
  assert.equal(r.data.status, 'DEVUELTO');
  eq = (await api('GET', '/equipment', null, tokens.alumno)).data.find((e) => e.id === eqId);
  assert.equal(eq.status, 'DISPONIBLE');

  // Historial
  const mv = await api('GET', `/movements?equipmentId=${eqId}`, null, tokens.admin);
  const actions = mv.data.map((m) => m.action);
  for (const a of ['PRESTAMO_SOLICITADO', 'PRESTAMO_AUTORIZADO', 'EQUIPO_ENTREGADO', 'EQUIPO_DEVUELTO']) {
    assert.ok(actions.includes(a), `falta ${a} en el historial`);
  }
  assert.equal((await api('GET', '/movements', null, tokens.alumno)).status, 403);
});

test('devolución con daño deja el equipo en DANADO y exige notas', async () => {
  let r = await api('POST', '/loans', { equipmentId: eqId, reason: 'Práctica', dueDate: future(2) }, tokens.alumno);
  const id = r.data.id;
  await api('POST', `/loans/${id}/authorize`, null, tokens.docente);
  await api('POST', `/loans/${id}/deliver`, null, tokens.encargado);
  assert.equal((await api('POST', `/loans/${id}/return`, { damaged: true }, tokens.encargado)).status, 400);
  r = await api('POST', `/loans/${id}/return`, { damaged: true, notes: 'Pantalla rota' }, tokens.encargado);
  assert.equal(r.data.return_damaged, 1);
  const eq = (await api('GET', '/equipment', null, tokens.alumno)).data.find((e) => e.id === eqId);
  assert.equal(eq.status, 'DANADO');

  // Equipo dañado no se puede pedir; el admin lo repara y vuelve a estar disponible
  assert.equal((await api('POST', '/loans', { equipmentId: eqId, reason: 'x', dueDate: future(1) }, tokens.alumno)).status, 409);
  assert.equal((await api('PATCH', `/equipment/${eqId}`, { status: 'DISPONIBLE' }, tokens.admin)).status, 200);
});

test('reglas de negocio: plazo, fecha pasada, límite de préstamos y cancelación ajena', async () => {
  const mk = (d, a = tokens.alumno2, id = eqId) => api('POST', '/loans', { equipmentId: id, reason: 'x', dueDate: d }, a);
  assert.equal((await mk(future(30))).status, 400); // plazo máximo
  assert.equal((await mk(future(-1))).status, 400); // fecha pasada

  // Límite de 2 préstamos activos
  const ids = [];
  for (const code of ['A', 'B', 'C']) {
    ids.push((await api('POST', '/equipment', { name: code, category: 'Cable', code: 'CAB-' + code }, tokens.admin)).data.id);
  }
  assert.equal((await mk(future(1), tokens.alumno2, ids[0])).status, 201);
  const second = await mk(future(1), tokens.alumno2, ids[1]);
  assert.equal(second.status, 201);
  assert.equal((await mk(future(1), tokens.alumno2, ids[2])).status, 409);

  // Otro alumno no puede cancelar una solicitud ajena; el dueño sí
  assert.equal((await api('POST', `/loans/${second.data.id}/cancel`, null, tokens.alumno)).status, 403);
  assert.equal((await api('POST', `/loans/${second.data.id}/cancel`, null, tokens.alumno2)).data.status, 'CANCELADO');

  // El alumno solo ve sus propias solicitudes
  const mine = await api('GET', '/loans', null, tokens.alumno2);
  assert.ok(mine.data.every((l) => l.requester_name === 'Alumno2'));
});

test('reporte resumen disponible para docente/admin y no para alumno', async () => {
  const r = await api('GET', '/reports/summary', null, tokens.admin);
  assert.equal(r.status, 200);
  assert.ok(r.data.loans.DEVUELTO >= 2);
  assert.equal((await api('GET', '/reports/summary', null, tokens.alumno)).status, 403);
});
