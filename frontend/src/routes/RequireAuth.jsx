import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { permisoDeRuta } from './permisoDeRuta';

export default function RequireAuth() {
  const { usuario, ultimoUsuarioId, loading, hasPermiso } = useAuth();
  const location = useLocation();

  if (loading) return null;
  if (!usuario) {
    const state = ultimoUsuarioId ? { from: location.pathname, usuarioId: ultimoUsuarioId } : undefined;
    return <Navigate to="/login" state={state} replace />;
  }
  // Sin permiso para la sección (ej. dirección escrita a mano): al inicio.
  // El backend igual rechaza los datos; esto evita mostrar la pantalla vacía.
  const modulo = permisoDeRuta(location.pathname);
  if (modulo && !hasPermiso(modulo, 'ver')) return <Navigate to="/" replace />;
  return <Outlet />;
}
