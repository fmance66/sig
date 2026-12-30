import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PANTALLAS_ADMIN, PANTALLAS_MODULOS } from '../../layout/pantallas';
import { PieInicio, Portada } from './Portada';
import { DESCRIPCIONES } from './descripciones';

const PANTALLAS = [...PANTALLAS_MODULOS, ...PANTALLAS_ADMIN];

// Entrada a un módulo: una tarjeta por grupo del menú con sus pantallas.
export default function InicioModulo({ mod, empresa }) {
  const { hasPermiso } = useAuth();
  const pantallas = PANTALLAS.filter(
    p => p.modulo === mod.id && (!p.permisoModulo || hasPermiso(p.permisoModulo, 'ver')),
  );
  const grupos = mod.menu
    .map(g => ({ ...g, pantallas: pantallas.filter(p => (p.ruta[1] ?? p.label) === g.label) }))
    .filter(g => g.pantallas.length);

  return (
    <div className="inicio">
      <Portada titulo={mod.label}>
        {empresa && <strong>{empresa.razon_social} · </strong>}
        {DESCRIPCIONES[mod.id]}
      </Portada>
      <div className="inicio-cuerpo">
        <div className="tarjetas tarjetas--grupos">
          {grupos.map(g => (
            <section key={g.label} className="tarjeta">
              <h2 className="tarjeta-titulo">
                <i className={g.icon} aria-hidden="true" />
                {g.label}
              </h2>
              <ul className="tarjeta-enlaces">
                {g.pantallas.map(p => (
                  <li key={`${p.ruta.join('/')}/${p.label}`}>
                    <Link to={p.path}>{p.label}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
      <PieInicio />
    </div>
  );
}
