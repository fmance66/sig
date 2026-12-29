-- Permisos del módulo 'iva' para el grupo admin (1): sin esta fila, entrar a
-- I.V.A. da "error de permisos". En algunas bases se había agregado a mano,
-- por eso el ON CONFLICT DO NOTHING.

BEGIN;

INSERT INTO sys_permiso (grupo, modulo, ver, crear, editar, eliminar)
VALUES (1, 'iva', true, true, true, true)
ON CONFLICT (grupo, modulo) DO NOTHING;

COMMIT;
