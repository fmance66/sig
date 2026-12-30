const pool = require('../config/db');
const { createCatalogoModel } = require('./catalogo');

const base = createCatalogoModel('sld_categoria',
  ['descripcion', 'sueldo', 'adicional', 'auxiliar', 'jornada', 'liquidacion', 'orden'],
  ['sueldo', 'adicional', 'auxiliar', 'orden'], { idColumn: ['id', 'convenio'] });

// empleados / recibos: cuántos la usan, de todas las empresas (los convenios son globales).
async function list({ convenio } = {}) {
  const { rows } = await pool.query(
    `SELECT c.convenio, c.id, c.descripcion, c.sueldo, c.adicional, c.auxiliar, c.jornada, c.liquidacion, c.orden,
            (SELECT COUNT(*)::int FROM sld_empleado e WHERE e.convenio = c.convenio AND e.categoria = c.id) AS empleados,
            (SELECT COUNT(*)::int FROM sld_recibo_empleado r WHERE r.convenio = c.convenio AND r.categoria = c.id) AS recibos
     FROM sld_categoria c
     WHERE ($1::text IS NULL OR c.convenio = $1)
     ORDER BY c.convenio, c.orden NULLS LAST, c.id`,
    [convenio || null]
  );
  return rows;
}

// Las claves foráneas son ON DELETE SET NULL: borrar una categoría en uso dejaría sin
// convenio ni categoría a sus empleados y recibos, así que solo se borra si nadie la usa.
async function remove([id, convenio]) {
  const { rowCount } = await pool.query(
    `DELETE FROM sld_categoria c
     WHERE c.id = $1 AND c.convenio = $2
       AND NOT EXISTS (SELECT 1 FROM sld_empleado e WHERE e.convenio = c.convenio AND e.categoria = c.id)
       AND NOT EXISTS (SELECT 1 FROM sld_recibo_empleado r WHERE r.convenio = c.convenio AND r.categoria = c.id)`,
    [id, convenio]
  );
  return rowCount > 0;
}

module.exports = { ...base, list, remove };
