import BotonVolver from '../components/BotonVolver';
import { useEmpresa } from '../context/EmpresaContext';
import GlobalDashboard from './GlobalDashboard';
import EmpresaDashboard from './EmpresaDashboard';
import SueldosDashboard from './SueldosDashboard';
import ContabilidadDashboard from './ContabilidadDashboard';
import IvaDashboard from './IvaDashboard';

const MODULOS = {
  sueldos: { nombre: 'Sueldos', Panel: SueldosDashboard },
  contabilidad: { nombre: 'Contabilidad', Panel: ContabilidadDashboard },
  iva: { nombre: 'I.V.A.', Panel: IvaDashboard },
};

// Sin `modulo`: panorama de la empresa activa o, si no hay, de todo el sistema.
export default function EstadisticasPage({ modulo }) {
  const { empresa } = useEmpresa();
  const mod = MODULOS[modulo];

  let contenido;
  if (mod && !empresa) {
    contenido = (
      <div className="tab-empty-msg">
        <i className="fa-solid fa-circle-info" />
        <span>Seleccioná una empresa para ver sus estadísticas.</span>
      </div>
    );
  } else if (mod) {
    contenido = <mod.Panel empresa={empresa} />;
  } else {
    contenido = empresa ? <EmpresaDashboard empresa={empresa} /> : <GlobalDashboard />;
  }

  return (
    <div className="page-estadisticas">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-chart-column" />
          {mod ? `Estadísticas de ${mod.nombre}` : 'Estadísticas generales'}
        </h2>
      </div>
      <p className="page-subtitle">{empresa ? empresa.razon_social : 'Todas las empresas'}</p>
      {contenido}
    </div>
  );
}
