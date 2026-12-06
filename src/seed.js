require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

const users = [
  ['Admin LabControl', 'admin@labcontrol.test', 'admin123', 'ADMIN'],
  ['Profe Rogelio', 'docente@labcontrol.test', 'docente123', 'DOCENTE'],
  ['Encargado Lab', 'encargado@labcontrol.test', 'encargado123', 'ENCARGADO'],
  ['Alumno Demo', 'alumno@labcontrol.test', 'alumno123', 'ALUMNO'],
];
const equipment = [
  ['Laptop Dell Latitude 1', 'Laptop', 'LAP-001', 'Laptop 14", 8GB RAM'],
  ['Laptop Dell Latitude 2', 'Laptop', 'LAP-002', 'Laptop 14", 8GB RAM'],
  ['Laptop HP ProBook', 'Laptop', 'LAP-003', 'Laptop 15", 16GB RAM'],
  ['Proyector Epson X1', 'Proyector', 'PRO-001', 'Proyector HDMI 3200 lúmenes'],
  ['Proyector BenQ', 'Proyector', 'PRO-002', 'Proyector HDMI/VGA'],
  ['Cable HDMI 3m', 'Cable', 'CAB-001', null],
  ['Cable VGA 3m', 'Cable', 'CAB-002', null],
  ['Multímetro Fluke', 'Herramienta', 'HER-001', 'Multímetro digital'],
  ['Kit de desarmadores', 'Herramienta', 'HER-002', 'Juego de 12 piezas'],
];

(async () => {
  await db.init();
  if ((await db.one('SELECT COUNT(*) AS n FROM users')).n > 0) {
    console.log('La base de datos ya tiene datos; no se vuelve a cargar el seed.');
    return;
  }
  await db.transaction(async (conn) => {
    for (const [n, e, p, r] of users) {
      await db.query('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)', [n, e, bcrypt.hashSync(p, 10), r], conn);
    }
    for (const e of equipment) {
      await db.query('INSERT INTO equipment (name, category, code, description) VALUES (?,?,?,?)', e, conn);
    }
  });
  console.log(`Seed listo en la base "${db.config.database}". Usuarios de prueba:`);
  users.forEach(([, e, p, r]) => console.log(`  ${r.padEnd(10)} ${e}  /  ${p}`));
})()
  .catch((err) => {
    console.error('No se pudo cargar el seed:', err.code || '', err.message);
    console.error('Revisa que MySQL esté encendido y los datos de conexión en tu archivo .env');
    process.exitCode = 1;
  })
  .finally(() => db.close());
