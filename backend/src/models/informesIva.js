const pool = require('../config/db');

// Los comprobantes se guardan siempre en positivo: los de un tipo con saldo RESTA (notas
// de crédito) entran a todos los informes con el signo cambiado.
const COMPROBANTES = `(
  SELECT x.modulo, x.tipo, x.comprobante, x.persona, x.empresa, x.fecha, x.periodo,
         x.razon_social, x.numero_documento, x.rubro, x.provincia, x.anulado, x.signo,
         x.neto * x.signo AS neto, x.exento * x.signo AS exento, x.nogravado * x.signo AS nogravado,
         x.iva * x.signo AS iva, x.total * x.signo AS total
  FROM (
    SELECT ic.*, CASE WHEN t.saldo = 'RESTA' THEN -1 ELSE 1 END AS signo
    FROM iva_comprobante ic
    LEFT JOIN iva_tipo_comprobante t ON t.id = ic.tipo AND t.empresa = ic.empresa
  ) x
)`;

// Comprobantes del período con neto/iva/exento/total y razón social/CUIT de la persona
// (mismo criterio de JOIN que el listado de comprobantes: si iva_comprobante.razon_social
// quedó vacío, se usa el de iva_persona).
// Las alícuotas ("10.5 21") salen de las líneas de I.V.A. con importe: la columna
// iva_comprobante.alicuotas es del sistema anterior y no se completa en los nuevos.
async function libro({ modulo, empresa, periodo }) {
  const { rows } = await pool.query(
    `SELECT c.modulo, c.tipo, c.comprobante, c.fecha, c.periodo,
            COALESCE(p.razon_social, c.razon_social) AS razon_social,
            COALESCE(p.numero_documento, c.numero_documento) AS numero_documento,
            c.neto, c.exento, c.nogravado, c.iva, c.total, c.anulado,
            tc.descripcion AS tipo_descripcion, al.alicuotas
     FROM ${COMPROBANTES} c
     LEFT JOIN iva_persona p ON p.modulo = c.modulo AND p.id = c.persona AND p.empresa = c.empresa
     LEFT JOIN iva_tipo_comprobante tc ON tc.id = c.tipo AND tc.empresa = c.empresa
     LEFT JOIN LATERAL (
       SELECT string_agg(a.alicuota::float8::text, ' ' ORDER BY a.alicuota) AS alicuotas
       FROM (
         SELECT DISTINCT COALESCE(ci.alicuota, i.alicuota) AS alicuota
         FROM iva_comprobante_impuesto ci
         JOIN iva_impuesto i ON i.id = ci.impuesto AND i.empresa = ci.empresa
         WHERE ci.modulo = c.modulo AND ci.tipo = c.tipo AND ci.comprobante = c.comprobante
           AND ci.persona = c.persona AND ci.empresa = c.empresa
           AND i.tipo = 'IVA' AND ci.importe <> 0
       ) a
     ) al ON true
     WHERE c.empresa = $1 AND c.periodo = $2
       AND ($3::text IS NULL OR c.modulo = $3)
     ORDER BY c.fecha, c.comprobante`,
    [empresa, periodo, modulo || null]
  );
  return rows;
}

// Agrupado por condición de I.V.A. de la persona, sumando neto/iva/exento/nogravado.
async function resumen({ modulo, empresa, periodo }) {
  const { rows } = await pool.query(
    `SELECT p.condicion_iva, COALESCE(bci.descripcion, 'Sin condición') AS condicion_iva_descripcion,
            COALESCE(SUM(c.neto), 0) AS neto, COALESCE(SUM(c.iva), 0) AS iva,
            COALESCE(SUM(c.exento), 0) AS exento, COALESCE(SUM(c.nogravado), 0) AS nogravado,
            COUNT(*) AS comprobantes
     FROM ${COMPROBANTES} c
     LEFT JOIN iva_persona p ON p.modulo = c.modulo AND p.id = c.persona AND p.empresa = c.empresa
     LEFT JOIN bas_condicion_iva bci ON bci.id = p.condicion_iva
     WHERE c.empresa = $1 AND c.periodo = $2
       AND ($3::text IS NULL OR c.modulo = $3)
     GROUP BY p.condicion_iva, bci.descripcion
     ORDER BY bci.descripcion NULLS LAST`,
    [empresa, periodo, modulo || null]
  );
  return rows;
}

// Aproximación de la Declaración Jurada de I.V.A.: Débito Fiscal (Ventas) y Crédito
// Fiscal (Compras) del período. No incluye Retenciones/Percepciones/Saldo de Libre
// Disponibilidad (fuera de esta fase, ver plan).
async function ddjj({ empresa, periodo }) {
  const { rows } = await pool.query(
    `SELECT
       COALESCE(SUM(neto) FILTER (WHERE modulo = 'VENTA'), 0)   AS total_neto_ventas,
       COALESCE(SUM(exento) FILTER (WHERE modulo = 'VENTA'), 0) AS total_exento_ventas,
       COALESCE(SUM(iva) FILTER (WHERE modulo = 'VENTA'), 0)    AS total_debito_fiscal,
       COALESCE(SUM(neto) FILTER (WHERE modulo = 'COMPRA'), 0)   AS total_neto_compras,
       COALESCE(SUM(exento) FILTER (WHERE modulo = 'COMPRA'), 0) AS total_exento_compras,
       COALESCE(SUM(iva) FILTER (WHERE modulo = 'COMPRA'), 0)    AS total_credito_fiscal
     FROM ${COMPROBANTES} c
     WHERE empresa = $1 AND periodo = $2`,
    [empresa, periodo]
  );
  const r = rows[0];
  const totalDebitoFiscal = Number(r.total_debito_fiscal);
  const totalCreditoFiscal = Number(r.total_credito_fiscal);
  return {
    totalNetoVentas: Number(r.total_neto_ventas),
    totalExentoVentas: Number(r.total_exento_ventas),
    totalDebitoFiscal,
    totalNetoCompras: Number(r.total_neto_compras),
    totalExentoCompras: Number(r.total_exento_compras),
    totalCreditoFiscal,
    saldoTecnico: totalDebitoFiscal - totalCreditoFiscal,
  };
}

// Comprobantes agrupados por tipo, con subtotales — a diferencia del Libro de IVA
// (listado plano comprobante por comprobante), acá se ve el total por tipo.
async function comprobantes({ modulo, empresa, periodo }) {
  const { rows } = await pool.query(
    `SELECT tc.id AS tipo, tc.descripcion AS tipo_descripcion,
            COUNT(*) AS comprobantes,
            COALESCE(SUM(c.neto), 0) AS neto, COALESCE(SUM(c.exento), 0) AS exento,
            COALESCE(SUM(c.nogravado), 0) AS nogravado, COALESCE(SUM(c.iva), 0) AS iva,
            COALESCE(SUM(c.total), 0) AS total
     FROM ${COMPROBANTES} c
     JOIN iva_tipo_comprobante tc ON tc.id = c.tipo AND tc.empresa = c.empresa
     WHERE c.empresa = $1 AND c.periodo = $2
       AND ($3::text IS NULL OR c.modulo = $3)
     GROUP BY tc.id, tc.descripcion
     ORDER BY tc.descripcion`,
    [empresa, periodo, modulo || null]
  );
  return rows;
}

// Agrupado por rubro del comprobante (bas_rubro) — muy pocos comprobantes reales
// tienen rubro cargado, la mayoría cae en "Sin rubro".
async function rubros({ modulo, empresa, periodo }) {
  const { rows } = await pool.query(
    `SELECT c.rubro, COALESCE(br.descripcion, 'Sin rubro') AS rubro_descripcion,
            COUNT(*) AS comprobantes,
            COALESCE(SUM(c.neto), 0) AS neto, COALESCE(SUM(c.exento), 0) AS exento,
            COALESCE(SUM(c.nogravado), 0) AS nogravado, COALESCE(SUM(c.iva), 0) AS iva,
            COALESCE(SUM(c.total), 0) AS total
     FROM ${COMPROBANTES} c
     LEFT JOIN bas_rubro br ON br.id = c.rubro AND br.empresa = c.empresa
     WHERE c.empresa = $1 AND c.periodo = $2
       AND ($3::text IS NULL OR c.modulo = $3)
     GROUP BY c.rubro, br.descripcion
     ORDER BY rubro_descripcion`,
    [empresa, periodo, modulo || null]
  );
  return rows;
}

// Agrupado por provincia del comprobante (bas_provincia — el id ES el nombre,
// no tiene columna descripcion aparte). Muy pocos comprobantes reales la tienen cargada.
async function provincias({ modulo, empresa, periodo }) {
  const { rows } = await pool.query(
    `SELECT COALESCE(c.provincia, 'Sin provincia') AS provincia,
            COUNT(*) AS comprobantes,
            COALESCE(SUM(c.neto), 0) AS neto, COALESCE(SUM(c.exento), 0) AS exento,
            COALESCE(SUM(c.nogravado), 0) AS nogravado, COALESCE(SUM(c.iva), 0) AS iva,
            COALESCE(SUM(c.total), 0) AS total
     FROM ${COMPROBANTES} c
     WHERE c.empresa = $1 AND c.periodo = $2
       AND ($3::text IS NULL OR c.modulo = $3)
     GROUP BY c.provincia
     ORDER BY provincia`,
    [empresa, periodo, modulo || null]
  );
  return rows;
}

// Totales por ítem en el período (cantidad/importe acumulados) — sin datos reales
// migrados todavía (iva_comprobante_item está vacía en los 6 dumps legacy).
async function items({ modulo, empresa, periodo }) {
  const { rows } = await pool.query(
    `SELECT ci.modulo, ci.item, it.descripcion AS item_descripcion, it.unidad,
            COUNT(DISTINCT (ci.tipo, ci.comprobante, ci.persona)) AS comprobantes,
            COALESCE(SUM(ci.cantidad * c.signo), 0) AS cantidad,
            COALESCE(SUM(ci.importe * c.signo), 0) AS importe, COALESCE(SUM(ci.iva * c.signo), 0) AS iva
     FROM iva_comprobante_item ci
     JOIN iva_item it ON it.modulo = ci.modulo AND it.id = ci.item AND it.empresa = ci.empresa
     JOIN ${COMPROBANTES} c ON c.modulo = ci.modulo AND c.tipo = ci.tipo AND c.comprobante = ci.comprobante
       AND c.persona = ci.persona AND c.empresa = ci.empresa
     WHERE c.empresa = $1 AND c.periodo = $2
       AND ($3::text IS NULL OR c.modulo = $3)
     GROUP BY ci.modulo, ci.item, it.descripcion, it.unidad
     ORDER BY it.descripcion`,
    [empresa, periodo, modulo || null]
  );
  return rows;
}

// Detalle línea por línea (a diferencia de `items`, que totaliza por ítem): cada
// fila es un ítem dentro de un comprobante puntual. Sin datos reales migrados.
async function itemsPorComprobante({ modulo, empresa, periodo }) {
  const { rows } = await pool.query(
    `SELECT ci.modulo, ci.tipo, ci.comprobante, ci.persona, ci.item, ci.empresa,
            ci.cantidad * c.signo AS cantidad, ci.precio, ci.importe * c.signo AS importe,
            ci.alicuota, ci.iva * c.signo AS iva,
            it.descripcion AS item_descripcion, it.unidad,
            c.fecha, tc.descripcion AS tipo_descripcion
     FROM iva_comprobante_item ci
     JOIN iva_item it ON it.modulo = ci.modulo AND it.id = ci.item AND it.empresa = ci.empresa
     JOIN ${COMPROBANTES} c ON c.modulo = ci.modulo AND c.tipo = ci.tipo AND c.comprobante = ci.comprobante
       AND c.persona = ci.persona AND c.empresa = ci.empresa
     JOIN iva_tipo_comprobante tc ON tc.id = c.tipo AND tc.empresa = c.empresa
     WHERE c.empresa = $1 AND c.periodo = $2
       AND ($3::text IS NULL OR c.modulo = $3)
     ORDER BY c.fecha, c.comprobante, it.descripcion`,
    [empresa, periodo, modulo || null]
  );
  return rows;
}

module.exports = { libro, resumen, ddjj, comprobantes, rubros, provincias, items, itemsPorComprobante };
