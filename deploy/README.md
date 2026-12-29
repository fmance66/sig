# Despliegue de SIG en otra PC

La PC destino solo necesita **Docker Desktop**: no hace falta Node, Git ni el código.

Los comandos de "Esta PC" se corren en PowerShell desde la raíz del repo, con Docker Desktop abierto.

| Situación | Paquete |
|---|---|
| PC nueva | `empaquetar.ps1 -ConDatos` |
| Actualizar | `empaquetar.ps1` (el que se arma con `-ConDatos` también sirve: si la PC ya tiene datos, no los pisa) |

En los dos casos, en la PC destino se ejecuta `INSTALAR.bat`. `VERSION.txt` dice de qué fecha y versión es el paquete; si hubo cambios después, volver a empaquetar.

## Primera instalación

**Esta PC**

```powershell
powershell -ExecutionPolicy Bypass -File deploy\empaquetar.ps1 -ConDatos
```

El script genera `deploy\paquete\` con la app y un dump de la base (`sig.dump`). El dump tiene datos reales, así que pasá la carpeta por USB.

**PC destino**

1. Instalar Docker Desktop (si Windows lo pide, activar WSL2) y reiniciar.
2. En Docker Desktop, dejar activado *Settings → General → Start Docker Desktop when you sign in*.
3. Copiar la carpeta `paquete` a cualquier lugar, por ejemplo el Escritorio.
4. Doble clic en `INSTALAR.bat` y esperar a que diga "Listo".
5. Abrir el acceso directo **SIG** que queda en el escritorio.
6. Borrar la carpeta `paquete`.

## Actualizar

**Esta PC**

```powershell
powershell -ExecutionPolicy Bypass -File deploy\empaquetar.ps1
```

Sin `-ConDatos`: el paquete lleva solo la app y los datos de la PC destino no se tocan.

**PC destino**

1. Copiar la carpeta `paquete`.
2. Doble clic en `INSTALAR.bat`.
3. Borrar la carpeta `paquete`.

Antes de actualizar, el instalador guarda una copia de los datos en `C:\SIG\backups\`. Si algo falla, se detiene y muestra el motivo.

Para volver a una de esas copias (**pisa** los datos actuales), en PowerShell y con el nombre real del archivo:

```powershell
docker stop sig_app
docker cp C:\SIG\backups\sig_AAAAMMDD_HHMMSS.dump sig_db:/tmp/volver.dump
docker exec sig_db pg_restore -U sueldos -d sueldos --clean --if-exists --no-owner --single-transaction /tmp/volver.dump
docker start sig_app
```

## Reemplazar los datos de la PC destino por los de esta PC

Esto **pisa** todo lo que se haya cargado en la PC destino.

**Esta PC:** `empaquetar.ps1 -ConDatos`, como en la primera instalación.

**PC destino:** abrir PowerShell en la carpeta `paquete` y ejecutar:

```powershell
powershell -ExecutionPolicy Bypass -File .\instalar.ps1 -ForzarRestauracion
```

---

## Detalles técnicos

No hacen falta para instalar.

### Qué hace cada script

- `empaquetar.ps1` (esta PC):
  1. Compila el frontend.
  2. Instala las dependencias de producción del backend en `deploy\.build\`.
  3. Construye la imagen `sig-app`.
  4. Deja en `deploy\paquete\` los archivos `sig-app.tar` (con las imágenes de la app y de postgres:16), `docker-compose.yml`, `instalar.ps1`, `INSTALAR.bat`, `VERSION.txt` (fecha y commit) y la carpeta `iconos\` (SIG y Main-IT en .svg/.png/.ico, copiados de `deploy\iconos\`).

  Con `-ConDatos` agrega `sig.dump` al paquete; se detiene si `schema_migrations` no tiene registradas todas las migraciones.
- `instalar.ps1` (PC destino):
  1. Corta si la PC no tiene datos y el paquete no trae `sig.dump`; si no, carga las imágenes.
  2. Instala en `C:\SIG` (el compose y un `.env` con `SESSION_SECRET`, que genera solo la primera vez).
  3. Levanta la base y, si tiene datos, guarda una copia en `C:\SIG\backups\` (no se borran solas).
  4. Restaura `sig.dump` solo si la base está vacía; con `-ForzarRestauracion`, siempre.
  5. Aplica las migraciones pendientes (`db/migrate.js`) con la imagen nueva. Si fallan, se detiene sin reemplazar la app.
  6. Levanta la app y comprueba que responda.
  7. Crea el acceso directo `SIG` a `http://localhost:3001`.

Los datos quedan en el volumen `sig_datos`: actualizar la app no los toca. Los contenedores tienen `restart: unless-stopped`, así que la app arranca sola con Docker Desktop.

### Decisiones y particularidades

- La imagen no ejecuta `RUN`: la red dentro de `docker build` falla en Docker Desktop, así que `empaquetar.ps1` compila el frontend e instala las dependencias del backend en el host, y el Dockerfile solo copia.
- La imagen parte de `postgres:16-alpine` para tener `pg_dump`/`psql` 16, que usa el backup desde la UI (`PG_DIRECTO=1`).
- **No** setear `NODE_ENV=production`: activaría la cookie `Secure` y el login no funcionaría sobre http.
- Los nombres de instalación (imagen, contenedores, volumen, carpeta, acceso directo) son `sig`. La base y el usuario de Postgres siguen llamándose `sueldos`, igual que en desarrollo.
- Si el instalador encuentra una instalación anterior con el nombre "Sueldos" (volumen `sueldos_datos`), hace lo siguiente:
  - Baja sus contenedores.
  - Copia los datos a `sig_datos`.
  - Borra `C:\Sueldos` y el acceso directo viejo.

  El volumen `sueldos_datos` queda como respaldo y se borra con `docker volume rm sueldos_datos`.
