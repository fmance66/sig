const app = require('./app');
const pool = require('./config/db');

const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');

app.listen(PORT, HOST, () => {
  console.log(`Backend corriendo en http://${HOST}:${PORT}`);
  pool.query('SELECT 1').catch((err) => {
    console.error(`[db] ATENCIÓN: ${pool.MENSAJE_DB_NO_DISPONIBLE} (${err.code || err.message})`);
  });
});
