import { Suspense, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { MODULES, ADMIN_MODULES } from './modules';
import AppHeader from './AppHeader';
import BuscadorPantallas from './BuscadorPantallas';
import MenuLateral from './MenuLateral';
import { PANTALLAS_ADMIN, PANTALLAS_MODULOS, pantallaDeRuta } from './pantallas';
import { useEmpresa } from '../context/EmpresaContext';
import { useAuth } from '../context/AuthContext';
import './AppLayout.css';

const ALL_MODULES = [...MODULES, ...ADMIN_MODULES];

// Módulos de nivel superior que tienen un permiso asociado (ver constants/modulos.js
// en el backend). 'ayuda'/'iva' no gatean nada — sin datos sensibles.
const PERMISO_MODULOS = ['sueldos', 'configuracion', 'contabilidad'];

export default function AppLayout() {
  const [activeModuleId, setActiveModuleId] = useState(null);
  const navigate = useNavigate();
  const { empresa } = useEmpresa();
  const { hasPermiso } = useAuth();
  const location = useLocation();
  const [buscadorVisible, setBuscadorVisible] = useState(false);
  const pantallaActual = pantallaDeRuta(location.pathname);

  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setBuscadorVisible(true);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  function puedeVer(mod) {
    return !PERMISO_MODULOS.includes(mod.id) || hasPermiso(mod.id, 'ver');
  }

  // Cambiar (o cerrar) la empresa deja atrás el módulo que estuviera activo —
  // si no, al elegir otra empresa se sigue viendo Sueldos en vez del panel
  // general de esa empresa.
  const empresaAnterior = useRef(empresa?.id);
  useEffect(() => {
    if (empresaAnterior.current === empresa?.id) return;
    empresaAnterior.current = empresa?.id;
    setActiveModuleId(null);
    navigate('/', { state: { moduleId: null } });
  }, [empresa?.id]);

  const pantallasVisibles = [...(empresa ? PANTALLAS_MODULOS : []), ...PANTALLAS_ADMIN].filter(
    p =>
      (!PERMISO_MODULOS.includes(p.modulo) || hasPermiso(p.modulo, 'ver')) &&
      (!p.permisoModulo || hasPermiso(p.permisoModulo, 'ver')),
  );

  function irAPantalla(p) {
    setActiveModuleId(p.modulo);
    navigate(p.path, { state: { moduleId: p.modulo } });
  }

  function handleHomeClick() {
    setActiveModuleId(null);
    navigate('/');
  }

  function handleModuleClick(moduleId) {
    const newId = activeModuleId === moduleId ? null : moduleId;
    setActiveModuleId(newId);
    const mod = ALL_MODULES.find(m => m.id === newId);
    navigate(mod?.path ?? '/', { state: { moduleId: newId } });
  }

  return (
    <div className="app-root">
      <AppHeader onBuscar={() => setBuscadorVisible(true)} />
      <BuscadorPantallas
        visible={buscadorVisible}
        pantallas={pantallasVisibles}
        onElegir={irAPantalla}
        onCerrar={() => setBuscadorVisible(false)}
      />

      <div className="app-body">
        <MenuLateral
          modulos={empresa ? MODULES.filter(puedeVer) : []}
          modulosAdmin={ADMIN_MODULES.filter(puedeVer)}
          moduloActivo={activeModuleId}
          onInicio={handleHomeClick}
          onModulo={handleModuleClick}
        />

        <div className="app-main">
          <main className="app-content">
            {pantallaActual?.ruta.length > 0 && (
              <nav className="app-migas" aria-label="Ubicación">
                {pantallaActual.ruta.map(paso => (
                  <span key={paso}>{paso} ›</span>
                ))}
                <span className="app-migas-actual">{pantallaActual.label}</span>
              </nav>
            )}
            {/* Las páginas se cargan bajo demanda (React.lazy en App.jsx): el layout queda visible mientras llega cada una. */}
            <Suspense
              fallback={
                <div className="page-loading">
                  <i className="fa-solid fa-spinner fa-spin" />
                  <span>Cargando...</span>
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  );
}
