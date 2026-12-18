import { Skeleton } from 'primereact/skeleton';
import './Esqueletos.css';

export function EsqueletoDashboard() {
  return (
    <div className="dashboard" aria-busy="true" aria-label="Cargando estadísticas">
      <div className="esq-encabezado">
        <Skeleton shape="circle" size="2.5rem" />
        <div className="esq-columna">
          <Skeleton width="16rem" height="1.4rem" />
          <Skeleton width="10rem" height="0.8rem" />
        </div>
      </div>
      <div className="esq-kpis">
        {[0, 1, 2, 3].map(i => (
          <Skeleton key={i} height="4.5rem" />
        ))}
      </div>
      <div className="esq-graficos">
        <Skeleton height="18rem" />
        <Skeleton height="18rem" />
      </div>
    </div>
  );
}

export function EsqueletoPagina() {
  return (
    <div className="esq-pagina" aria-busy="true" aria-label="Cargando">
      <Skeleton width="14rem" height="1.6rem" />
      <div className="esq-toolbar">
        <Skeleton width="18rem" height="2rem" />
        <Skeleton width="9rem" height="2rem" />
      </div>
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} height="2.1rem" />
      ))}
    </div>
  );
}
