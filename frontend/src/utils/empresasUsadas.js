// Orden de uso de las empresas (la última primero), por usuario y en este navegador.
const clave = usuarioId => `empresasUsadas:${usuarioId}`;

function leer(usuarioId) {
  try {
    const ids = JSON.parse(localStorage.getItem(clave(usuarioId)));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

export function registrarEmpresaUsada(usuarioId, empresaId) {
  const ids = [empresaId, ...leer(usuarioId).filter(id => id !== empresaId)];
  localStorage.setItem(clave(usuarioId), JSON.stringify(ids));
}

// Las que nunca se usaron quedan al final, en el orden en que vienen.
export function ordenarPorUso(usuarioId, empresas) {
  const ids = leer(usuarioId);
  const posicion = e => (ids.includes(e.id) ? ids.indexOf(e.id) : ids.length);
  return [...empresas].sort((a, b) => posicion(a) - posicion(b));
}
