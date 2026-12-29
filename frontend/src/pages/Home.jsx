import { useLocation } from 'react-router-dom';
import { useEmpresa } from '../context/EmpresaContext';
import { MODULES, ADMIN_MODULES } from '../layout/modules';
import { InicioEmpresa, InicioGeneral } from './inicio/InicioGeneral';
import InicioModulo from './inicio/InicioModulo';
import './Home.css';

const ALL_MODULES = [...MODULES, ...ADMIN_MODULES];

function UnderConstruction({ mod }) {
  return (
    <div className="under-construction">
      <div className="uc-icon-wrap">
        <i className="fa-solid fa-screwdriver-wrench uc-icon-bg" />
        <i className={`${mod.icon} uc-icon-front`} />
      </div>
      <h2 className="uc-title">{mod.label}</h2>
      <p className="uc-subtitle">Módulo en desarrollo</p>
      <p className="uc-desc">Estamos trabajando en este módulo. Próximamente disponible.</p>
    </div>
  );
}

export default function Home() {
  const { empresa } = useEmpresa();
  const location = useLocation();
  const moduleId = location.state?.moduleId;

  const mod = moduleId ? ALL_MODULES.find(m => m.id === moduleId) : null;

  // Sin empresa solo se puede entrar a los módulos de administración.
  if (mod && (empresa || ADMIN_MODULES.includes(mod))) {
    return mod.menu.length ? <InicioModulo mod={mod} empresa={empresa} /> : <UnderConstruction mod={mod} />;
  }

  return empresa ? <InicioEmpresa empresa={empresa} /> : <InicioGeneral />;
}
