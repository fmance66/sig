import { Button } from 'primereact/button';
import FiltroTexto from '../liquidaciones/FiltroTexto';
import Filtros from '../../../components/Filtros';
import PeriodoSelect from '../../../components/PeriodoSelect';
import { useEmpresa } from '../../../context/EmpresaContext';

// Panel de filtro compartido por las pantallas de Informes: mismo set de
// campos que ya filtra recibos.list() en el backend (período/legajo/
// convenio/categoría/grupo/estado). El campo extra de cada informe
// va en `principal` si tiene que verse siempre (Agrupado por) o como children
// si es un filtro más, dentro de "Filtros".
// Elegir un período llama a onBuscar(filtroNuevo); vaciarlo llama a
// onSinPeriodo, para las pantallas donde traer todos los períodos es excesivo.
export default function InformeFiltro({
  filtro,
  onChange,
  onBuscar,
  onLimpiar,
  onSinPeriodo = onBuscar,
  loading,
  principal,
  children,
  actions,
  ocultar = [],
}) {
  const { empresa } = useEmpresa();

  function handleChange(e) {
    const { name, value } = e.target;
    onChange(prev => ({ ...prev, [name]: value }));
  }

  function handlePeriodoChange(e) {
    const nuevo = { ...filtro, periodo: e.value || '' };
    onChange(nuevo);
    if (nuevo.periodo) onBuscar(nuevo);
    else onSinPeriodo(nuevo);
  }

  const { legajo, convenio, categoria, grupo, estado, concepto } = filtro;
  const secundarios = { legajo, convenio, categoria, grupo, estado, concepto: children && concepto };

  const oculto = campo => ocultar.includes(campo);

  return (
    <>
      <div className="informe-filtro">
        {!oculto('periodo') && (
          <div className="form-field">
            <label>Período</label>
            <PeriodoSelect
              value={filtro.periodo}
              onChange={handlePeriodoChange}
              disabled={loading}
              empresa={empresa?.id}
              placeholder=""
              style={{ width: '340px' }}
            />
          </div>
        )}
        {principal}
        <Filtros
          botones={
            <>
              <Button
                label="Buscar"
                icon="fa-solid fa-magnifying-glass"
                size="small"
                onClick={() => onBuscar()}
                loading={loading}
              />
              <Button
                label="Limpiar"
                icon="fa-solid fa-eraser"
                size="small"
                className="p-button-outlined"
                onClick={onLimpiar}
              />
            </>
          }
          valores={secundarios}
          abiertoInicial={oculto('periodo')}
        >
          <div className="form-field">
            <label>Legajo</label>
            <FiltroTexto name="legajo" value={filtro.legajo} onChange={handleChange} />
          </div>
          <div className="form-field">
            <label>Convenio</label>
            <FiltroTexto name="convenio" value={filtro.convenio} onChange={handleChange} />
          </div>
          <div className="form-field">
            <label>Categoría</label>
            <FiltroTexto name="categoria" value={filtro.categoria} onChange={handleChange} />
          </div>
          <div className="form-field">
            <label>Grupo</label>
            <FiltroTexto name="grupo" value={filtro.grupo} onChange={handleChange} />
          </div>
          {!oculto('estado') && (
            <div className="form-field">
              <label>Estado</label>
              <FiltroTexto name="estado" value={filtro.estado} onChange={handleChange} />
            </div>
          )}
          {children}
        </Filtros>
      </div>
      {actions && <div className="informe-filtro-acciones">{actions}</div>}
    </>
  );
}

export const FILTRO_VACIO = { periodo: '', legajo: '', convenio: '', categoria: '', grupo: '', estado: '' };
