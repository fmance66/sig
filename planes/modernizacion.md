# Plan de modernización del frontend

Rama: `modernizacion` · Fecha: 2026-12-18

Alcance acordado: **aspecto visual y base técnica**, las dos cosas. Para manejar los datos del servidor se eligió **TanStack Query**.

## Diagnóstico (estado al 2026-12-18)

| Aspecto | Hoy | Problema |
|---|---|---|
| Carga | 121 rutas y 117 imports fijos en `App.jsx` | Todos los módulos se descargan en un solo paquete al abrir la app |
| Datos del servidor | 182 funciones `load()` manuales con `useEffect` | No hay caché, y la carga y los errores se manejan distinto en cada pantalla |
| Formularios | ~900 `useState`, validación a mano | Código repetido y validaciones que no son uniformes |
| Avisos y confirmaciones | `Toast` propio en 92 páginas, `ConfirmDialog` propio en 57 | Lo mismo duplicado en cada página |
| Estilos | 780 `style={{...}}` en línea, PrimeFlex 3, CSS por página | PrimeFlex ya no se mantiene; cambiar el aspecto obliga a tocar cientos de lugares |
| Íconos | PrimeIcons + Font Awesome desde CDN | Sin internet la app se queda sin íconos; hay dos juegos de íconos mezclados |
| Calidad | Sin ESLint ni tests | Nada que detecte errores durante el refactor |
| Versiones | React 18, PrimeReact 10, tema `lara-light-blue` | Funcionan, pero están una generación atrás |

**Se mantienen y se extienden:** `CatalogoPage` (pantalla genérica para unas 18 tablas), `createCatalogoApi`, `global-tables.css`, `BuscadorTabla` y las convenciones de tamaños compactos.

## Principios

- Cada fase deja la app funcionando y se commitea por separado.
- Se migra por patrón, no pantalla por pantalla: primero lo genérico (`CatalogoPage`) y después las pantallas grandes.
- Nada de features nuevas mezcladas con el refactor.
- Si una pantalla cambia de aspecto, se verifica con Playwright.

## Fases

Como el objetivo incluye lo visual y lo técnico, el orden intercala las dos cosas: primero la red de seguridad, después la base técnica que simplifica las pantallas y recién entonces el rediseño, para no rediseñar código que se va a reescribir.

### Fase 0 — Red de seguridad
- ESLint (con `eslint-plugin-react-hooks`) y Prettier, más los scripts `lint` y `format`.
- Pruebas de humo con Playwright: login, elegir empresa, ABM de un catálogo, liquidar y ver un recibo, alta de un comprobante IVA.
- Se considera terminada cuando `npm run lint` corre sin errores nuevos y las pruebas de humo pasan.
- **Hecho.** Las pruebas de recibos e IVA quedaron de solo lectura (no liquidan ni guardan) porque corren contra la base real. Ver `frontend/e2e/README.md`.

### Fase 1 — Mejoras rápidas transversales
- Font Awesome instalado como paquete npm (`@fortawesome/fontawesome-free`) en lugar del CDN.
- `React.lazy` + `Suspense` por módulo (Sueldos, IVA, Contabilidad, Configuración, Informes).
- Un solo `Toast` y un solo `ConfirmDialog` globales, con los hooks `useNotificar()` y `useConfirmar()`, y quitar los locales a medida que se tocan las páginas.
- Se considera terminada cuando la app funciona sin internet y el paquete inicial pesa bastante menos (medir con `vite build`, antes y después).
- **Hecho**, con estas diferencias:
  - Font Awesome: solo se importa el estilo `solid`, que es el único que usa la app.
  - Carga diferida **por página** (110 páginas), no por módulo. `Home`, `Login` y el layout se cargan al inicio. Si una pestaña abierta pide archivos de una versión vieja, la app se recarga sola (`vite:preloadError`, como mucho una vez por minuto).
  - Avisos: se migraron los 93 `Toast` y los 57 `ConfirmDialog` de una sola vez, con un script, en lugar de hacerlo de a poco. `useNotificar()` devuelve el ref del `Toast` global, así que las llamadas `toast.current.show(...)` quedaron igual. No hizo falta `useConfirmar()`: `confirmDialog()` de PrimeReact ya es global.
  - Paquete inicial: **1,6 MB → 537 KB** de JS (**389 → 159 KB** comprimido).

### Fase 2 — Datos con TanStack Query
- `QueryClientProvider` en `main.jsx`, con la empresa activa dentro de las query keys (`['convenios', empresaId]`) para respetar el filtro por empresa.
- Hooks por recurso sobre la API axios existente: `useCatalogo(basePath)` y `useMutacionCatalogo(...)`, que invalidan la caché al guardar.
- Orden de migración: `CatalogoPage` (que cubre ~18 pantallas), luego las tablas maestras (empleados, conceptos, cuentas) y por último los informes.
- Se mantiene `axios` y `api/*.js`; solo cambia cómo se consumen.
- Context queda solo para el estado de UI y de sesión (Auth, Empresa). No se suma Zustand ni Redux.
- **Hecho (alcance acotado).** Se migró solo lo que se comparte entre pantallas; los informes y los listados propios de cada pantalla quedan con su `load()` y se migran cuando se toquen. Avance:
  - Infraestructura: `QueryProvider` (dentro de `NotificacionesProvider`, en `App.jsx`). Los errores de carga se avisan con el Toast global a partir de `meta.errorMessage` de cada consulta. Hay un reintento solo para errores de red o del servidor (nunca 4xx). La caché se vacía cuando se pierde la sesión.
  - Patrón por recurso en `api/<recurso>.js`: `use<Recurso>(empresa)` con clave `['<recurso>', empresa, ...]` y `enabled: !!empresa`, más `useInvalidar<Recurso>()` y `useEliminar<Recurso>()`. Al guardar se invalida `['<recurso>', empresa]`, que refresca todas las pantallas que usan ese recurso.
  - Migradas: `CatalogoPage` (~18 pantallas), Listado de Cuentas, Plan de Cuentas y Empleados (activos e inactivos). Los formularios siguen igual hasta la Fase 3.
  - El contador "Total: N registros" ya no se sincroniza con un `useEffect`: se calcula (sin filtro, todos; con filtro, lo que informa la tabla).
  - Datos compartidos: helper `api/consultas.js` (`useListaEmpresa`, `useListaGlobal`, `useInvalidar`). Hooks para ejercicios, centros de costo, asientos modelo, conceptos, liquidaciones (incluye `PeriodoSelect`), empresas (incluye el selector del encabezado), monedas, proyectos y, en IVA, períodos, personas, tipos de comprobante, puntos de venta, condiciones de venta, impuestos y modelos de comprobante. Los combos de catálogos genéricos (motivos, tipos de novedad, campos de historial) usan `useCatalogo` y comparten caché con su CatalogoPage.
  - `useEjercicioSeleccionado(empresa)` reemplaza el bloque repetido que elegía el ejercicio activo en 6 pantallas de Contabilidad.
  - Los maestros de esos recursos leen del hook e invalidan al guardar o borrar. Los diálogos piden sus combos solo cuando están abiertos (`enabled: visible`). Copiar Configuración invalida lo copiado en la empresa destino y Eliminación Masiva invalida las liquidaciones.
  - Pendiente (a propósito): los informes y los listados no compartidos (~60 archivos). La regla `set-state-in-effect` sigue en `warn` hasta que se migren.

### Fase 3 — Formularios
- `react-hook-form` + `zod`, con `Controller` para los inputs de PrimeReact.
- Primero `CatalogoPage`, después las pantallas grandes: `EmpleadosPage` (640 líneas), `ComprobanteDialog` (597), `DisenoFormularioPage` (593) y `ConceptosPage` (478).
- Respetar el layout de modales que ya está convenido (`form-row-12`, `form-field--checkbox`, `form-field-label-row`).
- **Hecho.** Avance:
  - Base: `components/form/Campos.jsx` (`CampoTexto`, `CampoTextarea`, `CampoNumero`, `CampoSelect`, `CampoFecha`, `CampoColor`, `CampoCheckbox`) conectados por `useFormContext`, con el error de zod debajo del input. Props de contenedor `full`, `span`, `acciones` (botones en línea con el label) y `alCambiar` (efecto al cambiar). `utils/esquemas.js`: `requerido(mensaje)` y `avisarErrores(toast)`.
  - A mano, con prueba e2e: `CatalogoPage`, `ConceptosPage`, `EmpleadosPage` (si falla una validación desde otra pestaña vuelve a «Empleado»), `ComprobanteDialog` (identidad + datos en un solo formulario; las letras del tipo pasan a `useQuery`) y `DisenoFormularioPage` (diseño y parámetros como dos formularios).
  - Con un convertidor automático, sin prueba propia (pendiente de prueba manual): los otros 40 formularios. Los campos que solo guardan su valor pasaron a `Campo*`; los que tienen `onChange` con efectos quedaron con su input original leyendo `useWatch`. Las validaciones simples de requerido pasaron al esquema; las compuestas siguen dentro del `handleSubmit` con su aviso.
  - Los editores de líneas dentro de un formulario (impuestos e ítems del comprobante, movimientos, líneas de modelo) siguen con `useState`: no son el formulario principal.

### Fase 4 — Aspecto visual

> **Avance:** tokens (`src/styles/tokens.css`) y modo oscuro por usuario hechos: columna `sys_usuario.tema`, `PUT /api/auth/tema`, tema Lara claro/oscuro cambiado en vivo desde `public/temas`. Los gráficos toman colores de `useColoresGrafico()` porque Chart.js no resuelve `var(--...)`. PrimeFlex ya no está: solo se usaban 5 utilidades (`mt-2`, `my-2`, `mt-3`, `ml-auto`, `pt-1`), que Tailwind 4 genera igual; va sin preflight (`src/styles/tailwind.css`). Búsqueda Ctrl+K y migas de pan hechas (índice en `layout/pantallas.js`). El Menubar de arriba se reemplazó por un menú lateral colapsable (`layout/MenuLateral.jsx`) con el árbol del módulo activo. Esqueletos de carga hechos: dashboards y carga de páginas con `components/esqueletos`, y las tablas vacías cargando muestran filas fantasma por una regla global en `global-tables.css` (sin tocar las ~110 tablas). Estilos en línea: los de color/maquetación (55) pasaron a clases Tailwind y tokens; quedan a propósito los anchos de columna de tabla (~650, son datos de cada columna y pasarlos a `w-[110px]` no aporta) y 7 valores dinámicos. **Fase 4 completa.**

- **Tokens de diseño** en variables CSS (colores, espacios, radios, sombras, tipografía) y reemplazo progresivo de los 780 estilos en línea.
- **Tema:** pasar a un tema actual de PrimeReact con **modo oscuro** opcional, guardado como preferencia del usuario en la base (ver Decisiones tomadas).
- **PrimeFlex → Tailwind** (opción soportada oficialmente por PrimeReact). Se migra en paralelo: las dos librerías conviven hasta que no quede PrimeFlex.
- **Navegación:** menú lateral colapsable en lugar del Menubar (que dio varios bugs de alineación), migas de pan (breadcrumbs) y un buscador global de pantallas (Ctrl+K) a partir de `layout/modules.js`.
- **Pantallas de inicio y dashboards:** unificar las tarjetas y los gráficos con los tokens.
- **Estados vacíos y de carga:** skeletons en lugar de pantallas en blanco, gracias a `isLoading` de TanStack Query.
- Se considera terminada cuando no queda PrimeFlex, el modo oscuro funciona en todas las pantallas y los estilos en línea se reducen al mínimo.

### Fase 5 — Actualización de versiones

> **Hecho:** React 19, PrimeReact 10.9.9, Vite 8 y menores; `e2e/recorrida.spec.js` abre todas las pantallas del menú y falla ante errores de consola. **No se hizo:** PrimeReact 11 (reescritura con temas en JS, sin los CSS de los que depende el modo oscuro; equivale a migrar de librería, queda como decisión aparte). Tampoco Font Awesome 7 ni PrimeIcons 8.

- React 19 y la versión vigente de PrimeReact, con las pruebas de la Fase 0 como respaldo.
- Revisar los workarounds conocidos (IconField con hijos condicionales, `activeIndex` controlado en TabView, `flex-shrink` de los íconos) para ver si siguen haciendo falta.

## Fuera de alcance

- **TypeScript:** se sigue con JavaScript. Para tipar alcanza con `zod` y JSDoc donde sume.
- **Cambiar PrimeReact por otra librería:** implicaría reescribir ~140 pantallas.
- **Cambios en el backend**, salvo la preferencia de modo oscuro por usuario.

## Decisiones tomadas

- **Estilos:** Tailwind (reemplaza a PrimeFlex).
- **Modo oscuro:** es una preferencia de cada usuario guardada en la base. Requiere una columna en la tabla de usuarios, que el endpoint de sesión la devuelva y un endpoint para cambiarla. Ese es el único cambio de backend del plan.
