const mysql = require('mysql2/promise');

const config = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'labcontrol',
};

// Pool de conexiones (se crea al llamar init())
let pool;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    role ENUM('ALUMNO','DOCENTE','ENCARGADO','ADMIN') NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS equipment (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL,
    code VARCHAR(40) NOT NULL UNIQUE,
    description VARCHAR(255) NULL,
    status ENUM('DISPONIBLE','RESERVADO','PRESTADO','DANADO','BAJA') NOT NULL DEFAULT 'DISPONIBLE',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS loans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    equipment_id INT NOT NULL,
    requester_id INT NOT NULL,
    authorizer_id INT NULL,
    reason VARCHAR(255) NOT NULL,
    status ENUM('PENDIENTE','AUTORIZADO','RECHAZADO','ENTREGADO','DEVUELTO','CANCELADO') NOT NULL DEFAULT 'PENDIENTE',
    due_date DATE NOT NULL,
    requested_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    authorized_at DATETIME NULL,
    delivered_at DATETIME NULL,
    returned_at DATETIME NULL,
    return_damaged TINYINT(1) NOT NULL DEFAULT 0,
    notes VARCHAR(255) NULL,
    FOREIGN KEY (equipment_id) REFERENCES equipment(id),
    FOREIGN KEY (requester_id) REFERENCES users(id),
    FOREIGN KEY (authorizer_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS movements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    action VARCHAR(60) NOT NULL,
    detail VARCHAR(255) NULL,
    user_id INT NOT NULL,
    equipment_id INT NULL,
    loan_id INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (equipment_id) REFERENCES equipment(id),
    FOREIGN KEY (loan_id) REFERENCES loans(id)
  )`,
];

// Crea la base de datos (si no existe), el pool y las tablas
async function init() {
  if (pool) return pool;
  if (!/^[A-Za-z0-9_]+$/.test(config.database)) throw new Error('DB_NAME solo puede tener letras, números y _');
  const boot = await mysql.createConnection({ host: config.host, port: config.port, user: config.user, password: config.password, allowPublicKeyRetrieval: true });
  await boot.query(`CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await boot.end();

  pool = mysql.createPool({
    ...config,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true, // fechas como texto "YYYY-MM-DD HH:MM:SS", sin problemas de zona horaria
    timezone: 'Z',
    allowPublicKeyRetrieval: true,
  });
  // Todas las conexiones trabajan en UTC para que NOW() y CURDATE() sean consistentes
  pool.pool.on('connection', (conn) => conn.query("SET time_zone = '+00:00'"));
  for (const sql of SCHEMA) await pool.query(sql + ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
  return pool;
}

// Ejecuta una consulta (ejecutor = pool o una conexión de transacción)
async function query(sql, params = [], exec) {
  const [rows] = await (exec || pool).query(sql, params);
  return rows;
}
const one = async (sql, params, exec) => (await query(sql, params, exec))[0] || null;

async function logMovement({ action, detail = null, userId, equipmentId = null, loanId = null }, exec) {
  await query('INSERT INTO movements (action, detail, user_id, equipment_id, loan_id) VALUES (?,?,?,?,?)',
    [action, detail, userId, equipmentId, loanId], exec);
}

// Ejecuta varias operaciones como una transacción
async function transaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

async function close() {
  if (pool) await pool.end();
  pool = null;
}

module.exports = { init, query, one, logMovement, transaction, close, config };
