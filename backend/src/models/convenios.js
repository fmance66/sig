const pool = require('../config/db');
const { createCatalogoModel } = require('./catalogo');

const base = createCatalogoModel('sld_convenio',
  ['descripcion', 'liquidacion', 'dias', 'horas', 'moneda', 'obra_social', 'grupo_de_conceptos', 'orden'],
  ['dias', 'horas', 'orden']);

// categorias: cuántas tiene, para mostrarlo en el listado.
async function list() {
  const { rows } = await pool.query(
    `SELECT c.*, (SELECT COUNT(*)::int FROM sld_categoria k WHERE k.convenio = c.id) AS categorias
     FROM sld_convenio c
     ORDER BY c.orden NULLS LAST, c.id`
  );
  return rows;
}

// Cuántos empleados y recibos lo usan, de todas las empresas (los convenios son globales).
async function getUso(id) {
  const { rows } = await pool.query(
    `SELECT (SELECT COUNT(*)::int FROM sld_empleado WHERE convenio = $1) AS empleados,
            (SELECT COUNT(*)::int FROM sld_recibo_empleado WHERE convenio = $1) AS recibos`,
    [id]
  );
  return rows[0];
}

// Borrar un convenio borra en cascada sus categorías, y eso deja sin convenio ni categoría a
// los empleados y recibos que las usan: solo se borra si nadie lo usa.
async function remove(id) {
  const { rowCount } = await pool.query(
    `DELETE FROM sld_convenio c
     WHERE c.id = $1
       AND NOT EXISTS (SELECT 1 FROM sld_empleado e WHERE e.convenio = c.id)
       AND NOT EXISTS (SELECT 1 FROM sld_recibo_empleado r WHERE r.convenio = c.id)`,
    [id]
  );
  return rowCount > 0;
}

module.exports = { ...base, list, getUso, remove };
