const { Pool } = require('pg');

const MENSAJE_DB_NO_DISPONIBLE =
  'No se puede conectar con la base de datos. Verifique que Docker y el contenedor de PostgreSQL estén levantados.';

const CODIGOS_CONEXION = new Set([
  'ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN', 'EHOSTUNREACH',
  '57P01', // admin_shutdown
  '57P03', // cannot_connect_now (Postgres arrancando)
]);

function esErrorConexion(err) {
  if (!err) return false;
  if (CODIGOS_CONEXION.has(err.code)) return true;
  // AggregateError: node prueba IPv4 e IPv6 de "localhost" y agrupa los ECONNREFUSED.
  if (Array.isArray(err.errors) && err.errors.some(esErrorConexion)) return true;
  return /Connection terminated|timeout exceeded when trying to connect/i.test(err.message || '');
}

// DATABASE_URL (Neon/Supabase) en producción; variables sueltas para el Postgres local de Docker.
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 10000,
    })
  : new Pool({
      host:     process.env.DB_HOST     || 'localhost',
      port:     process.env.DB_PORT     || 5432,
      database: process.env.DB_NAME     || 'sueldos',
      user:     process.env.DB_USER     || 'sueldos',
      password: process.env.DB_PASSWORD || 'sueldos123',
      connectionTimeoutMillis: 5000,
    });

// Los controllers atrapan el error y responden un 500 genérico, así que el
// middleware dbNoDisponible necesita saber por otro lado que la causa fue la conexión.
let disponible = true;
function marcar(err) {
  if (!err) disponible = true;
  else if (esErrorConexion(err)) disponible = false;
}

// pool.query usa this.connect internamente, así que esto cubre ambos caminos.
const connectOriginal = pool.connect.bind(pool);
pool.connect = (cb) => {
  if (cb) return connectOriginal((err, client, done) => { marcar(err); cb(err, client, done); });
  return connectOriginal().then(
    (client) => { marcar(null); return client; },
    (err) => { marcar(err); throw err; },
  );
};

// Sin este listener, si Postgres se cae con clientes ociosos en el pool, el
// evento 'error' no manejado tira abajo el proceso de Node.
pool.on('error', (err) => {
  marcar(err);
  console.error('[db] Error en conexión ociosa:', err.message);
});

pool.dbDisponible = () => disponible;
pool.esErrorConexion = esErrorConexion;
pool.MENSAJE_DB_NO_DISPONIBLE = MENSAJE_DB_NO_DISPONIBLE;

module.exports = pool;
