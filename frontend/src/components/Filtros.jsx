import { useState } from 'react';
import './Filtros.css';

// Filtros secundarios de una grilla: van plegados dentro de .filtros-toolbar /
// .informe-filtro, debajo del campo principal, que busca solo al elegirlo.
// `botones` (Buscar, Limpiar) va al final de los campos, dentro del panel.
// `valores` son los campos que contiene: si alguno está cargado se avisa
// cuántos, para que un filtro plegado no pase inadvertido. `abiertoInicial` es
// para las pantallas sin campo principal, donde Buscar es la única entrada.
export default function Filtros({ valores, botones, abiertoInicial = false, children }) {
  const [abierto, setAbierto] = useState(abiertoInicial);
  const activos = Object.values(valores).filter(Boolean).length;

  return (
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
  );
}
