import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { pantallaDeRuta } from './pantallas';
import './MenuLateral.css';

function contieneRuta(item, pathname) {
  if (item.path === pathname) return true;
  return item.items?.some(hijo => contieneRuta(hijo, pathname)) ?? false;
}

function Arbol({ items, nivel, prefijo, abiertos, alternar }) {
  const navigate = useNavigate();
  // Algunas entradas se distinguen solo por la query (?estado=inactivo).
  const { pathname: path, search } = useLocation();
  const pathname = path + search;
  const { hasPermiso } = useAuth();

  return (
    <ul className="menu-arbol" data-nivel={nivel}>
      {items
        .filter(item => !item.separator && (!item.permisoModulo || hasPermiso(item.permisoModulo, 'ver')))
        .map(item => {
          const clave = `${prefijo}/${item.label}`;
          if (item.items?.length) {
            const abierto = abiertos[clave] ?? contieneRuta(item, pathname);
            return (
              <li key={clave}>
                <button
                  className={`menu-grupo${abierto ? ' abierto' : ''}`}
                  aria-expanded={abierto}
                  onClick={() => alternar(clave, !abierto)}
                >
                  {item.icon && <i className={`${item.icon} menu-icono`} />}
                  <span className="menu-texto">{item.label}</span>
                  <i className="fa-solid fa-chevron-right menu-flecha" />
                </button>
                {abierto && (
                  <Arbol items={item.items} nivel={nivel + 1} prefijo={clave} abiertos={abiertos} alternar={alternar} />
                )}
              </li>
            );
          }
          // Si dos entradas abren la misma pantalla, se marca solo la principal.
          const activo = item.path === pathname && item.label === pantallaDeRuta(pathname)?.label;
          return (
            <li key={clave}>
              <button
                className={`menu-item${activo ? ' activo' : ''}`}
                disabled={!item.path}
                aria-current={activo ? 'page' : undefined}
                onClick={() => navigate(item.path)}
              >
                {item.icon && <i className={`${item.icon} menu-icono`} />}
                <span className="menu-texto">{item.label}</span>
              </button>
            </li>
          );
        })}
    </ul>
  );
}

export default function MenuLateral({ modulos, modulosAdmin, moduloActivo, onInicio, onModulo }) {
  // Arranca contraído, salvo que se lo haya dejado abierto con la flecha.
  const [colapsado, setColapsado] = useState(() => localStorage.getItem('menuFijado') !== '1');
  const [abiertos, setAbiertos] = useState({});

  function alternarColapsado(valor) {
    setColapsado(valor);
    localStorage.setItem('menuFijado', valor ? '0' : '1');
  }

  function alternar(clave, valor) {
    setAbiertos(a => ({ ...a, [clave]: valor }));
  }

  function handleModulo(mod) {
    // Colapsado no hay lugar para el árbol: elegir un módulo abre el menú, sin
    // cambiar la preferencia guardada.
    if (colapsado) {
      setColapsado(false);
      if (moduloActivo === mod.id) return;
    }
    onModulo(mod.id);
  }

  function botonModulo(mod) {
    const activo = moduloActivo === mod.id;
    return (
      <div key={mod.id} className={`menu-modulo${activo ? ' activo' : ''}`}>
        <button
          className={`module-btn${activo ? ' active' : ''}`}
          onClick={() => handleModulo(mod)}
          title={mod.label}
          aria-expanded={mod.menu.length ? activo : undefined}
        >
          <i className={`${mod.icon} module-icon`} />
          <span className="module-label">{mod.label}</span>
          {mod.menu.length > 0 && <i className="fa-solid fa-chevron-right menu-flecha" />}
        </button>
        {activo && !colapsado && mod.menu.length > 0 && (
          <Arbol items={mod.menu} nivel={0} prefijo={mod.id} abiertos={abiertos} alternar={alternar} />
        )}
      </div>
    );
  }

  return (
    <aside className={`app-sidebar${colapsado ? ' colapsado' : ''}`}>
      <nav className="sidebar-nav" aria-label="Menú principal">
        <div className="sidebar-top">
          <button className="sidebar-home-btn" onClick={onInicio} title="Inicio">
            <i className="fa-solid fa-house sidebar-home-icon" />
            <span className="sidebar-home-label">Inicio</span>
          </button>
          <button
            className="sidebar-colapsar"
            onClick={() => alternarColapsado(!colapsado)}
            title={colapsado ? 'Expandir menú' : 'Colapsar menú'}
            aria-label={colapsado ? 'Expandir menú' : 'Colapsar menú'}
          >
            <i className={`fa-solid ${colapsado ? 'fa-angles-right' : 'fa-angles-left'}`} />
          </button>
        </div>

        <div className="sidebar-scroll">
          {modulos.length > 0 && <div className="nav-group">{modulos.map(botonModulo)}</div>}
          <div className="nav-spacer" />
          <div className="nav-group nav-group-admin">{modulosAdmin.map(botonModulo)}</div>
        </div>
      </nav>
    </aside>
  );
}
