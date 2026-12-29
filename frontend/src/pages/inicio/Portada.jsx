import { version } from '../../../package.json';
import './Inicio.css';

export function Portada({ titulo, children }) {
  return (
    <header className="portada">
      <h1 className="portada-titulo">{titulo}</h1>
      <p className="portada-texto">{children}</p>
    </header>
  );
}

export function Tarjeta({ icono, titulo, children, onClick }) {
  return (
    <button type="button" className="tarjeta tarjeta--accion" onClick={onClick}>
      <span className="tarjeta-titulo">
        <i className={icono} />
        {titulo}
      </span>
      {children && <span className="tarjeta-texto">{children}</span>}
    </button>
  );
}

export function PieInicio() {
  return (
    <footer className="inicio-pie">
      <strong>MAIN IT</strong>
      <span>Sistema Integrado de Gestión</span>
      <span className="inicio-pie-version">Versión {version}</span>
    </footer>
  );
}
