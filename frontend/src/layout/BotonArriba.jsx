import { useEffect, useState } from 'react';
import './BotonArriba.css';

const DESDE_PX = 200;

// El que se desplaza es .app-content, no la ventana: por eso recibe su ref.
export default function BotonArriba({ contenedor }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = contenedor.current;
    const alDesplazar = () => setVisible(el.scrollTop > DESDE_PX);
    el.addEventListener('scroll', alDesplazar, { passive: true });
    return () => el.removeEventListener('scroll', alDesplazar);
  }, [contenedor]);

  if (!visible) return null;

  return (
    <button
      type="button"
      className="boton-arriba"
      aria-label="Volver arriba"
      title="Volver arriba"
      onClick={() => contenedor.current.scrollTo({ top: 0, behavior: 'smooth' })}
    >
      <i className="fa-solid fa-arrow-up" />
    </button>
  );
}
