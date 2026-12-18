-- Preferencia de tema (claro/oscuro) por usuario: la devuelve la sesión
-- (/api/auth/login y /me) y se cambia con PUT /api/auth/tema.

BEGIN;

ALTER TABLE sys_usuario
  ADD COLUMN IF NOT EXISTS tema VARCHAR(10) NOT NULL DEFAULT 'claro'
  CHECK (tema IN ('claro', 'oscuro'));

COMMIT;
