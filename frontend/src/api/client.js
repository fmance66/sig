import axios from 'axios';

const client = axios.create({
  // En dev, Vite proxea /api al backend local; en prod, Vercel no tiene backend
  // propio, así que necesita la URL completa del backend en Render.
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// AuthContext se registra acá al montar — client.js no es un componente y no
// puede usar el context directamente, así que expone estos setters en vez de
// importar AuthContext (evitaría un ciclo de imports).
let onUnauthorized = null;
let onForbidden = null;
let onDbNoDisponible = null;
let onBackendNoDisponible = null;
export function setAuthHandlers(handlers) {
  onUnauthorized = handlers.onUnauthorized ?? null;
  onForbidden = handlers.onForbidden ?? null;
  onDbNoDisponible = handlers.onDbNoDisponible ?? null;
  onBackendNoDisponible = handlers.onBackendNoDisponible ?? null;
}

const MENSAJE_BACKEND_NO_DISPONIBLE = 'No se puede conectar con el servidor. Verifique que el backend esté levantado.';

// Sin respuesta = el servidor no contesta (en prod, Render caído). En dev el
// proxy de Vite responde 500 con cuerpo vacío; los 500 del backend traen JSON.
function backendCaido(err) {
  if (err.code === 'ERR_CANCELED') return false;
  if (!err.response) return true;
  const { status, data } = err.response;
  return status === 502 || status === 504 || (status === 500 && data === '');
}

client.interceptors.response.use(
  res => res,
  err => {
    const url = err.config?.url ?? '';
    if (backendCaido(err)) {
      // Así las pantallas que muestran err.response.data.mensaje (login incluido)
      // muestran el motivo real en vez de su mensaje genérico.
      err.response = {
        ...(err.response ?? { status: 0 }),
        data: { estado: 'error', codigo: 'BACKEND_NO_DISPONIBLE', mensaje: MENSAJE_BACKEND_NO_DISPONIBLE },
      };
      if (!url.includes('/auth/login')) onBackendNoDisponible?.(MENSAJE_BACKEND_NO_DISPONIBLE);
      return Promise.reject(err);
    }
    const status = err.response?.status;
    if (status === 401 && !url.includes('/auth/login')) {
      onUnauthorized?.();
    } else if (status === 403) {
      onForbidden?.(err.response?.data?.mensaje);
    } else if (status === 503 && err.response?.data?.codigo === 'DB_NO_DISPONIBLE' && !url.includes('/auth/login')) {
      // Login ya muestra el mensaje en su propio formulario.
      onDbNoDisponible?.(err.response.data.mensaje);
    }
    return Promise.reject(err);
  },
);

// Dirección completa para abrir un archivo (PDF) en otra pestaña; omite los parámetros vacíos.
export function urlArchivo(ruta, params) {
  const conValor = Object.fromEntries(Object.entries(params).filter(([, v]) => v));
  return `${client.defaults.baseURL}${ruta}?${new URLSearchParams(conValor).toString()}`;
}

export default client;
