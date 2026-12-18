import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RequireAuth() {
  const { usuario, ultimoUsuarioId, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;
  if (!usuario) {
    const state = ultimoUsuarioId ? { from: location.pathname, usuarioId: ultimoUsuarioId } : undefined;
    return <Navigate to="/login" state={state} replace />;
  }
  return <Outlet />;
}
