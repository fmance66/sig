// Qué permiso (módulo de sys_permiso, ver backend/src/constants/modulos.js)
// hace falta para ver cada sección del frontend, según el inicio de la ruta.
// Se compara por prefijo y no contra layout/pantallas.js porque hay rutas con
// parámetros (ej. /sueldos/liquidaciones/recibo/:periodo/:empleado/:numero).
// Lo más específico va primero: Seguridad vive dentro de /configuracion pero
// tiene su propio permiso.
const PREFIJOS = [
  ['/configuracion/seguridad', 'seguridad'],
  ['/configuracion', 'configuracion'],
  ['/sueldos', 'sueldos'],
  ['/contabilidad', 'contabilidad'],
  ['/iva', 'iva'],
];

// Módulos de nivel superior del menú lateral que exigen permiso para mostrarse.
export const MODULOS_CON_PERMISO = ['sueldos', 'configuracion', 'contabilidad', 'iva'];

// Devuelve el módulo cuyo permiso 'ver' exige la ruta, o null si es libre
// (inicio, estadísticas generales, ayuda).
export function permisoDeRuta(pathname) {
  const encontrado = PREFIJOS.find(([prefijo]) => pathname === prefijo || pathname.startsWith(`${prefijo}/`));
  return encontrado ? encontrado[1] : null;
}
