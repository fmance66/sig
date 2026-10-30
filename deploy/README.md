# Despliegue con Docker — detalles técnicos

Los pasos a ejecutar están en [DESPLIEGUE.md](DESPLIEGUE.md).

La PC destino solo necesita **Docker Desktop**: no hace falta Node, Git ni el código.

## Qué hace cada script

- `empaquetar.ps1` (esta PC):
  1. Compila el frontend.
  2. Instala las dependencias de producción del backend en `deploy\.build\`.
  3. Construye la imagen `sig-app`.
  4. Deja en `deploy\paquete\` los archivos `sig-app.tar` (con las imágenes de la app y de postgres:16), `docker-compose.yml`, `instalar.ps1`, `INSTALAR.bat` y la carpeta `iconos\` (SIG y Main-IT en .svg/.png/.ico, copiados de `deploy\iconos\`).

  Con `-ConDatos` agrega `sig.dump` al paquete y avisa si `schema_migrations` no tiene registradas todas las migraciones.
- `instalar.ps1` (PC destino):
  1. Carga las imágenes.
  2. Instala en `C:\SIG` (el compose y un `.env` con `SESSION_SECRET`, que genera solo la primera vez).
  3. Levanta los contenedores.
  4. Restaura `sig.dump` solo si la base está vacía; con `-ForzarRestauracion`, siempre.
  5. Aplica las migraciones pendientes (`db/migrate.js`).
  6. Crea el acceso directo `SIG` a `http://localhost:3001`.

Los datos quedan en el volumen `sig_datos`: actualizar la app no los toca. Los contenedores tienen `restart: unless-stopped`, así que la app arranca sola con Docker Desktop.

## Detalles

- La imagen no ejecuta `RUN`: la red dentro de `docker build` falla en Docker Desktop, así que `empaquetar.ps1` compila el frontend e instala las dependencias del backend en el host, y el Dockerfile solo copia.
- La imagen parte de `postgres:16-alpine` para tener `pg_dump`/`psql` 16, que usa el backup desde la UI (`PG_DIRECTO=1`).
- **No** setear `NODE_ENV=production`: activaría la cookie `Secure` y el login no funcionaría sobre http.
- Los nombres de instalación (imagen, contenedores, volumen, carpeta, acceso directo) son `sig`. La base y el usuario de Postgres siguen llamándose `sueldos`, igual que en desarrollo.
- Si el instalador encuentra una instalación anterior con el nombre "Sueldos" (volumen `sueldos_datos`), hace lo siguiente:
  - Baja sus contenedores.
  - Copia los datos a `sig_datos`.
  - Borra `C:\Sueldos` y el acceso directo viejo.

  El volumen `sueldos_datos` queda como respaldo y se borra con `docker volume rm sueldos_datos`.
