import './MenuLateral.css';

// Solo elige el módulo: el detalle de pantallas está en las tarjetas de cada uno (InicioModulo).
export default function MenuLateral({ modulos, modulosAdmin, moduloActivo, enInicio, onInicio, onModulo }) {
  function boton(id, label, icon, activo, onClick) {
    return (
      <button
        key={id}
        type="button"
        className={`module-btn${activo ? ' active' : ''}`}
        aria-current={activo ? 'true' : undefined}
        onClick={onClick}
      >
        <i className={`${icon} module-icon`} aria-hidden="true" />
        <span>{label}</span>
      </button>
    );
  }

  const botonModulo = mod => boton(mod.id, mod.label, mod.icon, moduloActivo === mod.id, () => onModulo(mod.id));

  return (
    <nav className="app-sidebar" aria-label="Menú principal">
      <div className="nav-group">{boton('inicio', 'Inicio', 'fa-solid fa-house', enInicio, onInicio)}</div>
      {modulos.length > 0 && <div className="nav-group">{modulos.map(botonModulo)}</div>}
      <div className="nav-group nav-group-admin">{modulosAdmin.map(botonModulo)}</div>
    </nav>
  );
}
