# Pruebas end-to-end (Playwright)

Pruebas de humo de los circuitos críticos. Son la red de seguridad de la Fase 0 de `planes/modernizacion.md`.

## Configuración (una sola vez)

Crear `frontend/e2e/.env.local` (git lo ignora):

```
E2E_USUARIO=admin
E2E_PASSWORD=...
# Opcional, por defecto "Thompson y French S.A." (tiene recibos y comprobantes de IVA)
E2E_EMPRESA=Thompson y French S.A.
```

El usuario necesita permiso para ver Sueldos, Configuración e I.V.A.

## Correr

```
npm run e2e        # todas, en consola
npm run e2e:ui     # modo interactivo
```

La base (Docker) tiene que estar levantada. Si el backend (:3001) o el frontend (:3000) no están corriendo, Playwright los levanta solo y los baja al terminar. Si una prueba falla, el reporte con traza y captura queda en `playwright-report/`.

## Qué cubren

| Archivo                   | Circuito                                                           | ¿Modifica datos?                   |
| ------------------------- | ------------------------------------------------------------------ | ---------------------------------- |
| `login.spec.js`           | credenciales inválidas, ingreso y cierre de sesión                 | no                                 |
| `empresa.spec.js`         | elegir y cerrar empresa                                            | no                                 |
| `filtros.spec.js`         | filtros plegados de las grillas de Sueldos                         | no                                 |
| `inicio.spec.js`          | tarjetas del Inicio, entrada a un módulo y Estadísticas            | no                                 |
| `volver-arriba.spec.js`   | botón para volver arriba en páginas largas                         | no                                 |
| `empresas-inicio.spec.js` | tilde "Mostrar en Inicio" y orden por último uso                   | cambia un tilde y lo restaura      |
| `catalogo.spec.js`        | alta, modificación y baja de un convenio con código `E2E/PRUEBA 1` | crea y borra el convenio de prueba |
| `recibo.spec.js`          | listado de recibos del último período y apertura de un recibo      | no                                 |
| `iva.spec.js`             | abrir el alta de un comprobante de compra y recorrer sus pestañas  | no (cierra sin guardar)            |

A propósito, ninguna prueba liquida ni guarda comprobantes, porque corren contra la base real.

## Convención

La empresa activa vive solo en memoria, así que las pruebas la eligen con `abrirConEmpresa()` y navegan con `irA()` (clicks en el menú y en las tarjetas del módulo). Un `page.goto()` a mitad de una prueba perdería la empresa.
