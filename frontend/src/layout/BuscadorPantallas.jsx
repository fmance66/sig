import { useMemo, useState } from 'react';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { filtrarPantallas } from './pantallas';
import './BuscadorPantallas.css';

const MAX_RESULTADOS = 12;

export default function BuscadorPantallas({ visible, pantallas, onElegir, onCerrar }) {
  const [consulta, setConsulta] = useState('');
  const [indice, setIndice] = useState(0);

  const resultados = useMemo(
    () => filtrarPantallas(pantallas, consulta).slice(0, MAX_RESULTADOS),
    [pantallas, consulta],
  );

  function cerrar() {
    setConsulta('');
    setIndice(0);
    onCerrar();
  }

  function elegir(p) {
    cerrar();
    onElegir(p);
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndice(i => Math.min(i + 1, resultados.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndice(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && resultados[indice]) {
      elegir(resultados[indice]);
    }
  }

  return (
    <Dialog
      visible={visible}
      onHide={cerrar}
      showHeader={false}
      modal
      dismissableMask
      position="top"
      className="buscador-pantallas"
      style={{ width: '560px' }}
    >
      <div className="buscador-pantallas-input">
        <i className="fa-solid fa-magnifying-glass" />
        <InputText
          autoFocus
          value={consulta}
          onChange={e => {
            setConsulta(e.target.value);
            setIndice(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Ir a pantalla..."
          aria-label="Buscar pantalla"
        />
        <kbd>Esc</kbd>
      </div>
      <ul className="buscador-pantallas-lista" role="listbox">
        {resultados.map((p, i) => (
          <li
            key={`${p.modulo}-${p.ruta.join('/')}-${p.label}`}
            role="option"
            aria-selected={i === indice}
            className={i === indice ? 'activo' : undefined}
            onMouseEnter={() => setIndice(i)}
            onClick={() => elegir(p)}
          >
            <i className={p.icon} />
            <span className="buscador-pantallas-label">{p.label}</span>
            <span className="buscador-pantallas-ruta">{p.ruta.join(' › ')}</span>
          </li>
        ))}
        {!resultados.length && <li className="buscador-pantallas-vacio">Sin resultados</li>}
      </ul>
    </Dialog>
  );
}
