-- 019: cuentas contables sin cuenta padre, o que se apuntaban a sí mismas (venían así del
-- sistema original). Quedaban fuera de su rubro en el árbol del plan de cuentas.
-- El padre es el rubro (no imputable) más cercano por jerarquía: a 1.1.01.000.0005 le
-- corresponde 1.1.01.000.0000. Se puede repetir sin riesgo, por ejemplo tras un reset.
WITH cuentas AS (
  SELECT id, empresa, id_padre, imputable, regexp_replace(jerarquia, '(\.0+)+$', '') AS prefijo
    FROM cnt_cuenta
   WHERE jerarquia <> ''
), padres AS (
  SELECT DISTINCT ON (c.empresa, c.id) c.empresa, c.id, r.id AS padre
    FROM cuentas c
    JOIN cuentas r ON r.empresa = c.empresa AND r.imputable = false AND r.id <> c.id
                  AND starts_with(c.prefijo, r.prefijo || '.')
   WHERE c.id_padre IS NULL OR c.id_padre = '' OR c.id_padre = c.id
   ORDER BY c.empresa, c.id, length(r.prefijo) DESC
)
UPDATE cnt_cuenta c
   SET id_padre = p.padre
  FROM padres p
 WHERE c.empresa = p.empresa AND c.id = p.id;
