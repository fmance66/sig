import { MODULES, ADMIN_MODULES } from './modules';

// Aplana el árbol de menús en una lista de pantallas navegables, cada una con
// su ruta de menú (para las migas de pan y la búsqueda Ctrl+K).
function aplanar(items, modulo, ruta, salida, permisoModulo) {
  for (const item of items) {
    if (item.separator) continue;
    if (item.items?.length) {
      aplanar(item.items, modulo, [...ruta, item.label], salida, item.permisoModulo ?? permisoModulo);
    } else if (item.path) {
      salida.push({
        label: item.label,
        icon: item.icon || modulo.icon,
        path: item.path,
        modulo: modulo.id,
        ruta: [modulo.label, ...ruta],
        permisoModulo: item.permisoModulo ?? permisoModulo,
      });
    }
  }
  return salida;
}

function aplanarModulo(modulo) {
  const pantallas = [];
  if (modulo.path) {
    pantallas.push({ label: modulo.label, icon: modulo.icon, path: modulo.path, modulo: modulo.id, ruta: [] });
  }
  for (const grupo of modulo.menu) {
    if (grupo.items?.length) {
      pantallas.push(...aplanar(grupo.items, modulo, [grupo.label], [], grupo.permisoModulo));
    } else if (grupo.path) {
      pantallas.push({
        label: grupo.label,
        icon: grupo.icon,
        path: grupo.path,
        modulo: modulo.id,
        ruta: [modulo.label],
      });
    }
  }
  return pantallas;
}

export const PANTALLAS_MODULOS = MODULES.flatMap(aplanarModulo);
// Estadísticas generales no pertenece a ningún módulo: se llega desde el Inicio
// y desde el submenú Estadísticas de cada uno.
export const PANTALLAS_ADMIN = [
  { label: 'Estadísticas generales', icon: 'fa-solid fa-chart-column', path: '/estadisticas', modulo: null, ruta: [] },
  ...ADMIN_MODULES.flatMap(aplanarModulo),
];
const TODAS = [...PANTALLAS_ADMIN, ...PANTALLAS_MODULOS];

// Varias entradas del menú comparten ruta (Libro Diario → Listado de Asientos):
// gana la primera, que es la que está en el menú "natural" de la pantalla.
export function pantallaDeRuta(pathname) {
  return TODAS.find(p => p.path === pathname) ?? null;
}

export function normalizar(texto) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Todas las palabras tienen que aparecer, en el nombre o en su ruta de menú.
export function filtrarPantallas(pantallas, consulta) {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (!palabras.length) return pantallas;
  return pantallas.filter(p => {
    const texto = normalizar([p.label, ...p.ruta].join(' '));
    return palabras.every(w => texto.includes(w));
  });
}
