require('dotenv').config();
const app = require('./app');
const db = require('./db');

const PORT = process.env.PORT || 3000;

db.init()
  .then(() => {
    app.listen(PORT, () => console.log(`LabControl corriendo en http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('\nNo se pudo conectar a MySQL:', err.code || '', err.message);
    console.error('Revisa que MySQL esté encendido y que DB_HOST, DB_PORT, DB_USER y DB_PASSWORD en tu archivo .env sean correctos.');
    process.exit(1);
  });
