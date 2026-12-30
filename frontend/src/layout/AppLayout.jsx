import { Fragment, Suspense, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { MODULES, ADMIN_MODULES } from './modules';
import AppHeader from './AppHeader';
import BotonArriba from './BotonArriba';
import BuscadorPantallas from './BuscadorPantallas';
import MenuLateral from './MenuLateral';
import { EsqueletoPagina } from '../components/esqueletos/Esqueletos';
import { PANTALLAS_ADMIN, PANTALLAS_MODULOS, pantallaDeRuta } from './pantallas';
import { useEmpresa } from '../context/EmpresaContext';
import { useAuth } from '../context/AuthContext';
import { MODULOS_CON_PERMISO } from '../routes/permisoDeRuta';
import './AppLayout.css';

const ALL_MODULES = [...MODULES, ...ADMIN_MODULES];

// Módulos de nivel superior que tienen un permiso asociado (ver constants/modulos.js
// en el backend). 'ayuda' no exige permiso. Misma lista que el control de rutas.
const PERMISO_MODULOS = MODULOS_CON_PERMISO;

export default function AppLayout() {
  const [activeModuleId, setActiveModuleId] = useState(null);
  const navigate = useNavigate();
  const { empresa } = useEmpresa();
  const { hasPermiso } = useAuth();
  const location = useLocation();
  const contenido = useRef(null);
  const [buscadorVisible, setBuscadorVisible] = useState(false);
  const pantallaActual = pantallaDeRuta(location.pathname + location.search);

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

  function abrirModulo(moduleId) {
    setActiveModuleId(moduleId);
    const mod = ALL_MODULES.find(m => m.id === moduleId);
    navigate(mod?.path ?? '/', { state: { moduleId } });
  }

  const modulos = empresa ? MODULES.filter(puedeVer) : [];
  const modulosAdmin = ADMIN_MODULES.filter(puedeVer);

  // En la entrada de un módulo la miga actual es el módulo; en sus pantallas, un enlace a esa entrada.
  const enInicio = location.pathname === '/';
  const moduloInicio = enInicio ? ALL_MODULES.find(m => m.id === location.state?.moduleId) : null;
  const migaActual = pantallaActual?.label ?? moduloInicio?.label;

  return (
    <div className="app-root">
      <AppHeader onBuscar={() => setBuscadorVisible(true)} />
      <BuscadorPantallas
        visible={buscadorVisible}
        pantallas={pantallasVisibles}
        onElegir={irAPantalla}
        onCerrar={() => setBuscadorVisible(false)}
      />

      <nav className="app-migas" aria-label="Ubicación">
        <button className={migaActual ? undefined : 'app-migas-actual'} onClick={handleHomeClick}>
          Inicio
        </button>
        {pantallaActual?.ruta.map((paso, i) => (
          <Fragment key={paso}>
            <i className="fa-solid fa-chevron-right" />
            {i === 0 ? <button onClick={() => abrirModulo(pantallaActual.modulo)}>{paso}</button> : <span>{paso}</span>}
          </Fragment>
        ))}
        {migaActual && (
          <>
            <i className="fa-solid fa-chevron-right" />
            <span className="app-migas-actual">{migaActual}</span>
          </>
        )}
      </nav>

      <div className="app-body">
        <MenuLateral
          modulos={modulos}
          modulosAdmin={modulosAdmin}
          moduloActivo={activeModuleId}
          onInicio={handleHomeClick}
          onModulo={id => abrirModulo(activeModuleId === id ? null : id)}
        />

        <div className="app-main">
          <main className="app-content" ref={contenido}>
            {/* Las páginas se cargan bajo demanda (React.lazy en App.jsx): el layout queda visible mientras llega cada una. */}
            <Suspense fallback={<EsqueletoPagina />}>
              <Outlet context={{ modulos, modulosAdmin, abrirModulo }} />
            </Suspense>
          </main>
          <BotonArriba contenedor={contenido} />
        </div>
      </div>
    </div>
  );
}
