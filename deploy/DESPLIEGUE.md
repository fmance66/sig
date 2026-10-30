# Despliegue de SIG en otra PC

Los comandos de "Esta PC" se corren en PowerShell desde la raíz del repo, con Docker Desktop abierto.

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

## Reemplazar los datos de la PC destino por los de esta PC

Esto **pisa** todo lo que se haya cargado en la PC destino.

**Esta PC:** `empaquetar.ps1 -ConDatos`, como en la primera instalación.

**PC destino:** abrir PowerShell en la carpeta `paquete` y ejecutar:

```powershell
powershell -ExecutionPolicy Bypass -File .\instalar.ps1 -ForzarRestauracion
```

---

Los detalles técnicos (qué hace cada script y por qué) están en [README.md](README.md).
