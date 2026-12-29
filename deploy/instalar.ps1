# Instala o actualiza el sistema en esta PC a partir del paquete armado con empaquetar.ps1.
# Solo requiere Docker Desktop. Se ejecuta con doble clic en INSTALAR.bat.
#
# Los datos viven en un volumen de Docker: actualizar la app no los toca. El dump
# (sig.dump) solo se restaura si la base esta vacia, salvo -ForzarRestauracion.
# Antes de tocar una base con datos guarda una copia en <Destino>\backups.
param(
    [string]$Destino = "C:\SIG",
    [switch]$ForzarRestauracion
)

$ErrorActionPreference = "Stop"
$paquete = $PSScriptRoot

function Paso($texto) { Write-Host "`n==> $texto" -ForegroundColor Cyan }
function Chequear($mensaje) { if ($LASTEXITCODE -ne 0) { throw $mensaje } }

function EsperarSano($contenedor) {
    for ($i = 0; $i -lt 60; $i++) {
        $estado = cmd /c "docker inspect -f {{.State.Health.Status}} $contenedor 2>nul"
        if ($estado -eq "healthy") { return }
        Start-Sleep -Seconds 2
    }
    throw "El contenedor $contenedor no quedo listo. Revisar con: docker logs $contenedor"
}

Paso "Verificando Docker Desktop"
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw "Docker Desktop no esta instalado."
}
cmd /c "docker info >nul 2>&1"
if ($LASTEXITCODE -ne 0) {
    $exe = "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    if (Test-Path $exe) { Start-Process $exe }
    Write-Host "Esperando a que inicie Docker Desktop..."
    for ($i = 0; $i -lt 60; $i++) {
        Start-Sleep -Seconds 5
        cmd /c "docker info >nul 2>&1"
        if ($LASTEXITCODE -eq 0) { break }
    }
    cmd /c "docker info >nul 2>&1"
    Chequear "Docker Desktop no arranco. Abrirlo a mano y volver a ejecutar."
}

Get-Content (Join-Path $paquete "VERSION.txt")

$sinDatos = "Esta PC no tiene datos de SIG y el paquete no trae sig.dump. Para una PC nueva, armar el paquete con: empaquetar.ps1 -ConDatos"
$volumenes = docker volume ls -q
Chequear "No se pudo consultar Docker."
if (-not (Test-Path (Join-Path $paquete "sig.dump")) -and -not ($volumenes -contains "sig_datos") -and -not ($volumenes -contains "sueldos_datos")) {
    throw $sinDatos
}

Paso "Cargando imagenes (tarda un rato)"
docker load -i (Join-Path $paquete "sig-app.tar")
Chequear "Fallo docker load."

# Instalaciones hechas cuando el sistema se llamaba "Sueldos": se bajan sus contenedores
# (ocupan el puerto 3001) y se copian sus datos al volumen nuevo. El volumen viejo
# sueldos_datos no se borra, queda como respaldo.
$volViejo = docker volume ls -q --filter "name=^sueldos_datos$"
$volNuevo = docker volume ls -q --filter "name=^sig_datos$"
if ($volViejo -and -not $volNuevo) {
    Paso "Migrando la instalacion anterior (Sueldos) a SIG"
    cmd /c "docker rm -f sueldos_app sueldos_prod_db >nul 2>&1"
    cmd /c "docker network rm sueldos_default >nul 2>&1"
    docker volume create sig_datos | Out-Null
    Chequear "No se pudo crear el volumen sig_datos."
    docker run --rm -v sueldos_datos:/desde -v sig_datos:/hacia postgres:16 cp -a /desde/. /hacia/
    Chequear "No se pudieron copiar los datos de la instalacion anterior."
    $escritorio = [Environment]::GetFolderPath("Desktop")
    Remove-Item (Join-Path $escritorio "Sueldos.url") -ErrorAction SilentlyContinue
    if ((Test-Path "C:\Sueldos") -and ($Destino -ne "C:\Sueldos")) { Remove-Item -Recurse -Force "C:\Sueldos" }
}

Paso "Preparando $Destino"
New-Item -ItemType Directory -Force $Destino | Out-Null
Copy-Item (Join-Path $paquete "docker-compose.yml") $Destino -Force
$envPath = Join-Path $Destino ".env"
if (-not (Test-Path $envPath)) {
    $bytes = New-Object byte[] 32
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $secret = -join ($bytes | ForEach-Object { $_.ToString("x2") })
    [IO.File]::WriteAllText($envPath, "SESSION_SECRET=$secret`n", [Text.Encoding]::ASCII)
}

$dump = Join-Path $paquete "sig.dump"
Push-Location $Destino
try {
    # Primero solo la base: si algo falla antes del final, la version anterior de la
    # app sigue siendo la que esta instalada.
    Paso "Levantando la base de datos"
    docker compose up -d db
    Chequear "Fallo docker compose up db."
    EsperarSano "sig_db"

    # No alcanza con contar tablas: migrate.js crea schema_migrations aun en una base vacia.
    $existe = docker exec sig_db psql -U sueldos -d sueldos -tAc "SELECT to_regclass('public.sys_usuario') IS NOT NULL"
    Chequear "No se pudo consultar la base."
    $conDatos = $existe -eq "t"

    if ($conDatos) {
        Paso "Haciendo copia de seguridad de los datos actuales"
        $carpetaBackup = Join-Path $Destino "backups"
        New-Item -ItemType Directory -Force $carpetaBackup | Out-Null
        $backup = Join-Path $carpetaBackup ("sig_" + (Get-Date -Format "yyyyMMdd_HHmmss") + ".dump")
        docker exec sig_db pg_dump -U sueldos -d sueldos -F c -f /tmp/backup.dump
        Chequear "Fallo la copia de seguridad: no se actualizo nada."
        docker cp sig_db:/tmp/backup.dump $backup
        Chequear "No se pudo guardar la copia de seguridad: no se actualizo nada."
        docker exec sig_db rm /tmp/backup.dump | Out-Null
        Write-Host "Guardada en $backup"
    }

    if (-not $conDatos -or $ForzarRestauracion) {
        if (-not (Test-Path $dump)) { throw $sinDatos }
        Paso "Restaurando datos desde sig.dump"
        docker compose stop app
        docker cp $dump sig_db:/tmp/sig.dump
        Chequear "No se pudo copiar el dump al contenedor."
        # En una sola transaccion: si falla, la base queda como estaba.
        docker exec sig_db pg_restore -U sueldos -d sueldos --clean --if-exists --no-owner --single-transaction /tmp/sig.dump
        Chequear "Fallo la restauracion de sig.dump. La base quedo como estaba."
        docker exec sig_db rm /tmp/sig.dump | Out-Null
    } elseif (Test-Path $dump) {
        Write-Host "La base ya tiene datos: no se restaura sig.dump (usar -ForzarRestauracion para pisarlos)." -ForegroundColor Yellow
    }

    Paso "Aplicando migraciones pendientes"
    docker compose run --rm -T app node /app/db/migrate.js
    Chequear "Fallaron las migraciones, no se instalo la version nueva. Revisar los mensajes de arriba."

    Paso "Levantando la aplicacion"
    docker compose up -d
    Chequear "Fallo docker compose up. Hay otro programa usando el puerto 3001?"
} finally {
    Pop-Location
}

$responde = $false
for ($i = 0; $i -lt 30 -and -not $responde; $i++) {
    try {
        Invoke-WebRequest "http://localhost:3001/" -UseBasicParsing -TimeoutSec 5 | Out-Null
        $responde = $true
    } catch { Start-Sleep -Seconds 1 }
}
if (-not $responde) { throw "La aplicacion no responde. Revisar con: docker logs sig_app" }
Copy-Item (Join-Path $paquete "VERSION.txt") $Destino -Force

Paso "Creando acceso directo en el escritorio"
$escritorio = [Environment]::GetFolderPath("Desktop")
[IO.File]::WriteAllText((Join-Path $escritorio "SIG.url"), "[InternetShortcut]`r`nURL=http://localhost:3001`r`n", [Text.Encoding]::ASCII)

Paso "Listo"
Write-Host "Abrir 'SIG' en el escritorio o http://localhost:3001" -ForegroundColor Green
Write-Host "La app arranca sola junto con Docker Desktop (dejar activado 'Start Docker Desktop when you sign in')."
