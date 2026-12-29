-- Empresas que aparecen como tarjeta en el Inicio. Las ocultas siguen disponibles
-- en "Seleccionar empresa" y en Administrar empresas.
ALTER TABLE sys_empresa
  ADD COLUMN IF NOT EXISTS mostrar_inicio BOOLEAN NOT NULL DEFAULT true;
