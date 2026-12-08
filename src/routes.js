const express = require('express');
const bcrypt = require('bcryptjs');
const { query, one, logMovement, transaction } = require('./db');
const { signToken, requireAuth, requireRole } = require('./auth');

const router = express.Router();

const MAX_ACTIVE_LOANS = 2; // préstamos activos por usuario
const MAX_LOAN_DAYS = 7; // plazo máximo de un préstamo
const ROLES = ['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN'];
const ACTIVE = ['PENDIENTE', 'AUTORIZADO', 'ENTREGADO'];

// Envuelve handlers async para capturar errores
const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe un registro con esos datos' });
    if (e.status) return res.status(e.status).json({ error: e.message });
    console.error(e);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// Error controlado que se convierte en respuesta HTTP (útil dentro de transacciones)
const httpError = (status, message) => Object.assign(new Error(message), { status });

const LOAN_SELECT = `
  SELECT l.*, e.name AS equipment_name, e.code AS equipment_code,
         u.name AS requester_name, a.name AS authorizer_name,
         CASE WHEN l.status = 'ENTREGADO' AND l.due_date < CURDATE() THEN 1 ELSE 0 END AS overdue
  FROM loans l
  JOIN equipment e ON e.id = l.equipment_id
  JOIN users u ON u.id = l.requester_id
  LEFT JOIN users a ON a.id = l.authorizer_id
`;

// ---------- AUTH ----------
router.post('/auth/register', wrap(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Nombre, correo y contraseña son obligatorios' });
  if (password.length < 6) return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  if (await one('SELECT id FROM users WHERE email = ?', [email.toLowerCase()])) {
    return res.status(409).json({ error: 'Ese correo ya está registrado' });
  }
  // El registro público siempre crea ALUMNO; otros roles los crea el administrador
  const info = await query('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)',
    [name, email.toLowerCase(), bcrypt.hashSync(password, 10), 'ALUMNO']);
  res.status(201).json({ id: info.insertId, name, email: email.toLowerCase(), role: 'ALUMNO' });
}));

router.post('/auth/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const user = await one('SELECT * FROM users WHERE email = ?', [(email || '').toLowerCase()]);
  if (!user || !user.active || !bcrypt.compareSync(password || '', user.password_hash)) {
    return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
  }
  res.json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}));

router.get('/auth/me', requireAuth, wrap(async (req, res) => {
  res.json(await one('SELECT id, name, email, role FROM users WHERE id = ?', [req.user.id]));
}));

// ---------- USUARIOS (admin) ----------
router.get('/users', requireAuth, requireRole('ADMIN'), wrap(async (req, res) => {
  res.json(await query('SELECT id, name, email, role, active, created_at FROM users ORDER BY id'));
}));

router.post('/users', requireAuth, requireRole('ADMIN'), wrap(async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password || !ROLES.includes(role)) {
    return res.status(400).json({ error: 'Datos inválidos. Roles: ' + ROLES.join(', ') });
  }
  if (await one('SELECT id FROM users WHERE email = ?', [email.toLowerCase()])) {
    return res.status(409).json({ error: 'Ese correo ya está registrado' });
  }
  const info = await query('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)',
    [name, email.toLowerCase(), bcrypt.hashSync(password, 10), role]);
  await logMovement({ action: 'USUARIO_CREADO', detail: `${email} (${role})`, userId: req.user.id });
  res.status(201).json({ id: info.insertId, name, email: email.toLowerCase(), role });
}));

router.patch('/users/:id', requireAuth, requireRole('ADMIN'), wrap(async (req, res) => {
  const { role, active } = req.body || {};
  const user = await one('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  if (user.id === req.user.id) return res.status(400).json({ error: 'No puedes modificar tu propio usuario' });
  if (role !== undefined && !ROLES.includes(role)) return res.status(400).json({ error: 'Rol inválido' });
  const newActive = active === undefined ? user.active : (active ? 1 : 0);
  await query('UPDATE users SET role = ?, active = ? WHERE id = ?', [role ?? user.role, newActive, user.id]);
  await logMovement({ action: 'USUARIO_MODIFICADO', detail: `${user.email}: rol=${role ?? user.role}, activo=${newActive}`, userId: req.user.id });
  res.json({ ok: true });
}));

// ---------- EQUIPOS ----------
router.get('/equipment', requireAuth, wrap(async (req, res) => {
  const { status, category, q } = req.query;
  let sql = 'SELECT * FROM equipment WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (category) { sql += ' AND category = ?'; params.push(category); }
  if (q) { sql += ' AND (name LIKE ? OR code LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
  res.json(await query(sql + ' ORDER BY category, name', params));
}));

router.post('/equipment', requireAuth, requireRole('ADMIN'), wrap(async (req, res) => {
  const { name, category, code, description } = req.body || {};
  if (!name || !category || !code) return res.status(400).json({ error: 'Nombre, categoría y código son obligatorios' });
  if (await one('SELECT id FROM equipment WHERE code = ?', [code])) {
    return res.status(409).json({ error: 'Ya existe un equipo con ese código' });
  }
  const info = await query('INSERT INTO equipment (name, category, code, description) VALUES (?,?,?,?)',
    [name, category, code, description || null]);
  await logMovement({ action: 'EQUIPO_CREADO', detail: `${code} - ${name}`, userId: req.user.id, equipmentId: info.insertId });
  res.status(201).json(await one('SELECT * FROM equipment WHERE id = ?', [info.insertId]));
}));

router.patch('/equipment/:id', requireAuth, requireRole('ADMIN'), wrap(async (req, res) => {
  const eq = await one('SELECT * FROM equipment WHERE id = ?', [req.params.id]);
  if (!eq) return res.status(404).json({ error: 'Equipo no encontrado' });
  const { name, category, description, status } = req.body || {};
  if (status !== undefined) {
    // El admin solo puede reparar (DANADO -> DISPONIBLE) o dar de baja; PRESTADO/RESERVADO los controla el flujo de préstamos
    if (!['DISPONIBLE', 'BAJA'].includes(status)) return res.status(400).json({ error: 'Estado permitido: DISPONIBLE o BAJA' });
    if (['PRESTADO', 'RESERVADO'].includes(eq.status)) return res.status(409).json({ error: 'El equipo está en un préstamo activo' });
  }
  await query('UPDATE equipment SET name = ?, category = ?, description = ?, status = ? WHERE id = ?',
    [name ?? eq.name, category ?? eq.category, description ?? eq.description, status ?? eq.status, eq.id]);
  await logMovement({ action: 'EQUIPO_MODIFICADO', detail: status ? `Estado: ${eq.status} -> ${status}` : 'Datos actualizados', userId: req.user.id, equipmentId: eq.id });
  res.json(await one('SELECT * FROM equipment WHERE id = ?', [eq.id]));
}));

// ---------- PRÉSTAMOS ----------
router.get('/loans', requireAuth, wrap(async (req, res) => {
  const { status } = req.query;
  let sql = LOAN_SELECT + ' WHERE 1=1';
  const params = [];
  // El alumno solo ve sus propias solicitudes
  if (req.user.role === 'ALUMNO') { sql += ' AND l.requester_id = ?'; params.push(req.user.id); }
  if (status) { sql += ' AND l.status = ?'; params.push(status); }
  res.json(await query(sql + ' ORDER BY l.id DESC', params));
}));

router.post('/loans', requireAuth, requireRole('ALUMNO', 'DOCENTE'), wrap(async (req, res) => {
  const { equipmentId, reason, dueDate } = req.body || {};
  if (!equipmentId || !reason || !dueDate) return res.status(400).json({ error: 'Equipo, motivo y fecha de devolución son obligatorios' });

  const due = new Date(dueDate);
  const today = new Date(new Date().toISOString().slice(0, 10));
  if (isNaN(due)) return res.status(400).json({ error: 'Fecha de devolución inválida' });
  const days = Math.round((due - today) / 86400000);
  if (days < 0) return res.status(400).json({ error: 'La fecha de devolución no puede estar en el pasado' });
  if (days > MAX_LOAN_DAYS) return res.status(400).json({ error: `El plazo máximo de préstamo es de ${MAX_LOAN_DAYS} días` });

  const loanId = await transaction(async (conn) => {
    // Bloquea el equipo con FOR UPDATE para validar su disponibilidad atómicamente frente a concurrencia
    const eq = await one('SELECT * FROM equipment WHERE id = ? FOR UPDATE', [equipmentId], conn);
    if (!eq) throw httpError(404, 'Equipo no encontrado');
    if (eq.status !== 'DISPONIBLE') throw httpError(409, `El equipo no está disponible (estado: ${eq.status})`);

    const marks = ACTIVE.map(() => '?').join(',');
    const active = (await one(`SELECT COUNT(*) AS n FROM loans WHERE requester_id = ? AND status IN (${marks}) FOR UPDATE`, [req.user.id, ...ACTIVE], conn)).n;
    if (active >= MAX_ACTIVE_LOANS) throw httpError(409, `Ya tienes ${MAX_ACTIVE_LOANS} préstamos activos`);
    
    const dup = await one(`SELECT id FROM loans WHERE requester_id = ? AND equipment_id = ? AND status IN (${marks})`, [req.user.id, eq.id, ...ACTIVE], conn);
    if (dup) throw httpError(409, 'Ya tienes una solicitud activa para este equipo');

    const info = await query('INSERT INTO loans (equipment_id, requester_id, reason, due_date) VALUES (?,?,?,?)',
      [eq.id, req.user.id, reason, dueDate], conn);
    
    await logMovement({ action: 'PRESTAMO_SOLICITADO', detail: reason, userId: req.user.id, equipmentId: eq.id, loanId: info.insertId }, conn);
    return info.insertId;
  });

  res.status(201).json(await one(LOAN_SELECT + ' WHERE l.id = ?', [loanId]));
}));

const getLoan = (id) => one('SELECT * FROM loans WHERE id = ?', [id]);
const sendLoan = async (res, id) => res.json(await one(LOAN_SELECT + ' WHERE l.id = ?', [id]));

// Cambia el estado de un préstamo y del equipo dentro de una transacción, para que siempre queden consistentes
async function transition(loan, { eqStatus, fields, movement, guard }) {
  await transaction(async (conn) => {
    // Bloquea la fila del equipo para evitar que dos personas lo tomen al mismo tiempo
    const eq = await one('SELECT * FROM equipment WHERE id = ? FOR UPDATE', [loan.equipment_id], conn);
    if (guard) guard(eq);
    const sets = Object.keys(fields).map((k) => `${k} = ?`).join(', ');
    await query(`UPDATE loans SET ${sets} WHERE id = ?`, [...Object.values(fields), loan.id], conn);
    if (eqStatus) await query('UPDATE equipment SET status = ? WHERE id = ?', [eqStatus, loan.equipment_id], conn);
    await logMovement({ ...movement, equipmentId: loan.equipment_id, loanId: loan.id }, conn);
  });
}

// Docente autoriza
router.post('/loans/:id/authorize', requireAuth, requireRole('DOCENTE', 'ADMIN'), wrap(async (req, res) => {
  const loan = await getLoan(req.params.id);
  if (!loan) return res.status(404).json({ error: 'Préstamo no encontrado' });
  if (loan.status !== 'PENDIENTE') return res.status(409).json({ error: `Solo se pueden autorizar solicitudes PENDIENTES (actual: ${loan.status})` });
  if (loan.requester_id === req.user.id) return res.status(403).json({ error: 'No puedes autorizar tu propia solicitud' });
  await transition(loan, {
    eqStatus: 'RESERVADO',
    fields: { status: 'AUTORIZADO', authorizer_id: req.user.id, authorized_at: new Date() },
    movement: { action: 'PRESTAMO_AUTORIZADO', userId: req.user.id },
    guard: (eq) => { if (eq.status !== 'DISPONIBLE') throw httpError(409, `El equipo ya no está disponible (estado: ${eq.status})`); },
  });
  await sendLoan(res, loan.id);
}));

// Docente rechaza
router.post('/loans/:id/reject', requireAuth, requireRole('DOCENTE', 'ADMIN'), wrap(async (req, res) => {
  const loan = await getLoan(req.params.id);
  if (!loan) return res.status(404).json({ error: 'Préstamo no encontrado' });
  if (loan.status !== 'PENDIENTE') return res.status(409).json({ error: 'Solo se pueden rechazar solicitudes PENDIENTES' });
  const { notes } = req.body || {};
  await transition(loan, {
    fields: { status: 'RECHAZADO', authorizer_id: req.user.id, notes: notes || null },
    movement: { action: 'PRESTAMO_RECHAZADO', detail: notes || null, userId: req.user.id },
  });
  await sendLoan(res, loan.id);
}));

// El solicitante cancela (antes de la entrega)
router.post('/loans/:id/cancel', requireAuth, wrap(async (req, res) => {
  const loan = await getLoan(req.params.id);
  if (!loan) return res.status(404).json({ error: 'Préstamo no encontrado' });
  const owner = loan.requester_id === req.user.id;
  if (!owner && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Solo quien solicitó el préstamo puede cancelarlo' });
  if (!['PENDIENTE', 'AUTORIZADO'].includes(loan.status)) return res.status(409).json({ error: 'Solo se cancelan solicitudes PENDIENTES o AUTORIZADAS' });
  await transition(loan, {
    eqStatus: loan.status === 'AUTORIZADO' ? 'DISPONIBLE' : null,
    fields: { status: 'CANCELADO' },
    movement: { action: 'PRESTAMO_CANCELADO', userId: req.user.id },
  });
  await sendLoan(res, loan.id);
}));

// Encargado entrega el equipo
router.post('/loans/:id/deliver', requireAuth, requireRole('ENCARGADO', 'ADMIN'), wrap(async (req, res) => {
  const loan = await getLoan(req.params.id);
  if (!loan) return res.status(404).json({ error: 'Préstamo no encontrado' });
  if (loan.status !== 'AUTORIZADO') return res.status(409).json({ error: 'Solo se entregan préstamos AUTORIZADOS' });
  await transition(loan, {
    eqStatus: 'PRESTADO',
    fields: { status: 'ENTREGADO', delivered_at: new Date() },
    movement: { action: 'EQUIPO_ENTREGADO', userId: req.user.id },
  });
  await sendLoan(res, loan.id);
}));

// Encargado recibe el equipo (con o sin daños)
router.post('/loans/:id/return', requireAuth, requireRole('ENCARGADO', 'ADMIN'), wrap(async (req, res) => {
  const loan = await getLoan(req.params.id);
  if (!loan) return res.status(404).json({ error: 'Préstamo no encontrado' });
  if (loan.status !== 'ENTREGADO') return res.status(409).json({ error: 'Solo se reciben préstamos ENTREGADOS' });
  const { damaged, notes } = req.body || {};
  if (damaged && !notes) return res.status(400).json({ error: 'Describe el daño en las notas' });
  await transition(loan, {
    eqStatus: damaged ? 'DANADO' : 'DISPONIBLE',
    fields: { status: 'DEVUELTO', returned_at: new Date(), return_damaged: damaged ? 1 : 0, notes: notes || null },
    movement: { action: damaged ? 'EQUIPO_DEVUELTO_DANADO' : 'EQUIPO_DEVUELTO', detail: notes || null, userId: req.user.id },
  });
  await sendLoan(res, loan.id);
}));

// ---------- HISTORIAL Y REPORTES ----------
router.get('/movements', requireAuth, requireRole('ADMIN', 'ENCARGADO', 'DOCENTE'), wrap(async (req, res) => {
  const { equipmentId } = req.query;
  let sql = `SELECT m.*, u.name AS user_name, e.code AS equipment_code, e.name AS equipment_name
             FROM movements m JOIN users u ON u.id = m.user_id LEFT JOIN equipment e ON e.id = m.equipment_id`;
  const params = [];
  if (equipmentId) { sql += ' WHERE m.equipment_id = ?'; params.push(equipmentId); }
  res.json(await query(sql + ' ORDER BY m.id DESC LIMIT 200', params));
}));

router.get('/reports/summary', requireAuth, requireRole('ADMIN', 'ENCARGADO', 'DOCENTE'), wrap(async (req, res) => {
  const count = async (table) => Object.fromEntries(
    (await query(`SELECT status AS k, COUNT(*) AS n FROM ${table} GROUP BY status`)).map((r) => [r.k, Number(r.n)]));
  res.json({
    equipment: await count('equipment'),
    loans: await count('loans'),
    overdue: Number((await one("SELECT COUNT(*) AS n FROM loans WHERE status = 'ENTREGADO' AND due_date < CURDATE()")).n),
    topEquipment: (await query(`SELECT e.name, e.code, COUNT(*) AS prestamos FROM loans l
      JOIN equipment e ON e.id = l.equipment_id GROUP BY e.id, e.name, e.code ORDER BY prestamos DESC LIMIT 5`))
      .map((r) => ({ ...r, prestamos: Number(r.prestamos) })),
  });
}));

module.exports = router;
