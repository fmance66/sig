import { useState } from 'react';
import './Filtros.css';

// Filtros secundarios de una grilla: van plegados dentro de .filtros-toolbar /
// .informe-filtro, debajo del campo principal. `botones` (Buscar, Limpiar) va
// al lado del campo principal y, con el panel abierto, al final de los campos.
// `valores` son los campos que contiene: si alguno está cargado se avisa
// cuántos, para que un filtro plegado no pase inadvertido.
export default function Filtros({ valores, botones, children }) {
  const [abierto, setAbierto] = useState(false);
  const activos = Object.values(valores).filter(Boolean).length;

  return (
    <>
      {!abierto && botones}
      <div className="filtros-plegables">
        <button
          type="button"
          className="filtros-plegables-titulo"
          aria-expanded={abierto}
          onClick={() => setAbierto(!abierto)}
        >
          <i className={`fa-solid fa-caret-${abierto ? 'down' : 'right'}`} />
          Filtros
          {activos > 0 && (
            <span className="filtros-plegables-activos">
              {activos} {activos === 1 ? 'activo' : 'activos'}
            </span>
          )}
        </button>
        {abierto && (
          <div className="filtros-plegables-campos">
            {children}
            <div className="filtros-plegables-botones">{botones}</div>
          </div>
        )}
      </div>
    </>
  );
}
