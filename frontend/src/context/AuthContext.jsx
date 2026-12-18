import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as api from '../api/auth';
import { setAuthHandlers } from '../api/client';
import { useNotificar } from './NotificacionesContext';
import { aplicarTema } from '../utils/tema';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [permisos, setPermisos] = useState({});
  const [loading, setLoading] = useState(true);
  // Sobrevive a un 401 (para volver a la misma pantalla si reingresa el mismo
  // usuario) pero no a un logout explícito.
  const [ultimoUsuarioId, setUltimoUsuarioId] = useState(null);
  const toast = useNotificar();
  const queryClient = useQueryClient();
  const ultimoAviso = useRef(0);

  const aplicarSesion = useCallback(resultado => {
    setUsuario(resultado.usuario);
    setPermisos(resultado.permisos);
    aplicarTema(resultado.usuario.tema);
    setUltimoUsuarioId(resultado.usuario.id);
  }, []);

  // Sin sesión no debe quedar nada en caché que vea el próximo usuario.
  const limpiarSesion = useCallback(() => {
    setUsuario(null);
    setPermisos({});
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    api
      .getMe()
      .then(res => aplicarSesion(res.data.resultado))
      .catch(() => limpiarSesion())
      .finally(() => setLoading(false));
  }, [aplicarSesion, limpiarSesion]);

  // Una pantalla dispara varios requests juntos: un solo aviso por tanda.
  function avisarNoDisponible(summary, detail) {
    const ahora = Date.now();
    if (ahora - ultimoAviso.current < 15000) return;
    ultimoAviso.current = ahora;
    toast.current?.show({ severity: 'error', summary, detail, life: 15000 });
  }

  // La sesión es por cookie (no token en localStorage) — si el backend
  // devuelve 401 en cualquier request, significa que ya no hay sesión activa.
  useEffect(() => {
    setAuthHandlers({
      onUnauthorized: limpiarSesion,
      onForbidden: mensaje =>
        toast.current?.show({
          severity: 'warn',
          summary: 'Sin permiso',
          detail: mensaje || 'No tiene permiso para realizar esta acción',
        }),
      onDbNoDisponible: mensaje => avisarNoDisponible('Base de datos no disponible', mensaje),
      onBackendNoDisponible: mensaje => avisarNoDisponible('Servidor no disponible', mensaje),
    });
    return () => setAuthHandlers({});
  }, [limpiarSesion]);

  async function login(usuarioInput, password) {
    const res = await api.login(usuarioInput, password);
    aplicarSesion(res.data.resultado);
    return res.data.resultado.usuario;
  }

  async function logout() {
    try {
      await api.logout();
    } finally {
      setUltimoUsuarioId(null);
      limpiarSesion();
    }
  }

  // Se aplica enseguida y se guarda en la base; si falla, vuelve al anterior.
  async function cambiarTema(tema) {
    const anterior = usuario?.tema ?? 'claro';
    aplicarTema(tema);
    setUsuario(u => (u ? { ...u, tema } : u));
    try {
      await api.setTema(tema);
    } catch {
      aplicarTema(anterior);
      setUsuario(u => (u ? { ...u, tema: anterior } : u));
      toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudo guardar el tema' });
    }
  }

  function hasPermiso(modulo, accion = 'ver') {
    return !!permisos[modulo]?.[accion];
  }

  return (
    <AuthContext.Provider
      value={{ usuario, ultimoUsuarioId, permisos, loading, login, logout, hasPermiso, cambiarTema }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
