const pool = require('../config/db');

function respuesta() {
  return { estado: 'error', codigo: 'DB_NO_DISPONIBLE', mensaje: pool.MENSAJE_DB_NO_DISPONIBLE };
}

// Reemplaza el 500 genérico que arman los controllers por un 503 con mensaje
// claro cuando la causa real es que la base no responde.
function interceptarRespuesta(req, res, next) {
  const jsonOriginal = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 500 && !pool.dbDisponible()) {
      res.status(503);
      return jsonOriginal(respuesta());
    }
    return jsonOriginal(body);
  };
  next();
}

// Errores que llegan por next(err), p. ej. el store de sesiones en Postgres.
function manejarError(err, req, res, next) {
  if (!res.headersSent && (pool.esErrorConexion(err) || !pool.dbDisponible())) {
    console.error('[db] Base de datos no disponible:', err.message);
    return res.status(503).json(respuesta());
  }
  next(err);
}

module.exports = { interceptarRespuesta, manejarError };
