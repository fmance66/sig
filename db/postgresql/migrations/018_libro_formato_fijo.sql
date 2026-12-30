-- Libro de sueldos con formato fijo (backend/src/pdf/libroArt52.js), una hoja por recibo.
-- Las secciones anteriores (CABECERA, EMPLEADO...) quedan: se usan si no hay un formato fijo activo.
BEGIN;

ALTER TABLE sld_formulario_libro ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE sld_formulario_libro ADD COLUMN IF NOT EXISTS modelo_fijo VARCHAR(20) CHECK (modelo_fijo IN ('ART_52'));

CREATE UNIQUE INDEX IF NOT EXISTS sld_formulario_libro_activo_uk
    ON sld_formulario_libro (empresa) WHERE activo;

INSERT INTO sld_formulario_libro (empresa, nombre, descripcion, orientacion, pagina, orden, modelo_fijo, activo)
SELECT id, 'LIBRO_ART_52', 'Libro de Sueldos art. 52 Ley 20.744', 'VERTICAL', 'A4', 0, 'ART_52', TRUE
  FROM sys_empresa
ON CONFLICT (empresa, nombre) DO NOTHING;

COMMIT;
