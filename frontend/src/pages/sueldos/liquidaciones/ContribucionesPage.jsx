import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import * as api from '../../../api/liquidaciones';
import FiltroTexto from './FiltroTexto';
import FiltrosEmpleado from './FiltrosEmpleado';
import Filtros from '../../../components/Filtros';
import PeriodoSelect from '../../../components/PeriodoSelect';
import BotonVolver from '../../../components/BotonVolver';
import { useEmpresa } from '../../../context/EmpresaContext';
import './liquidaciones.css';
import { useNotificar } from '../../../context/NotificacionesContext';
import { ordenarPorFecha } from '../../../utils/ordenarPorFecha';
import { useRecordado } from '../../../utils/useRecordado';
import { ordenarNumeros } from '../../../utils/ordenarNumeros';

// El período es un nombre ("Agosto 2026", "2do SAC 2019"): por texto queda alfabético.
const ordenarPeriodos = ordenarPorFecha('periodo_fecha');

const money = v =>
  v === null || v === undefined
    ? '—'
    : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const EMPTY_FILTRO = { periodo: '', legajo: '', convenio: '', categoria: '', grupo: '', estado: '' };

export default function ContribucionesPage({ columna = 'CONTRIBUCION' }) {
  const { empresa } = useEmpresa();
  const [filtro, setFiltro] = useRecordado('filtro', EMPTY_FILTRO);
  const [registros, setRegistros] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expandedRows, setExpandedRows] = useState(null);
  const [detallePorRecibo, setDetallePorRecibo] = useState({});
  const toast = useNotificar();

  useEffect(() => {
    if (empresa) buscar();
  }, [columna, empresa?.id]);

  function rowId(r) {
    return `${r.periodo}|${r.empleado}|${r.numero}`;
  }

  function handleFiltroChange(e) {
    const { name, value } = e.target;
    setFiltro(prev => ({ ...prev, [name]: value }));
  }

  async function buscar(f = filtro) {
    if (!f.periodo) {
      setRegistros([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getListadoContribuciones({ ...f, columna, empresa: empresa?.id });
      setRegistros(res.data.resultado.map(r => ({ ...r, _id: rowId(r) })));
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo obtener el listado' });
    } finally {
      setLoading(false);
    }
  }

  function handlePeriodoChange(e) {
    const nuevo = { ...filtro, periodo: e.value || '' };
    setFiltro(nuevo);
    buscar(nuevo);
  }

  function limpiarFiltros() {
    setFiltro(EMPTY_FILTRO);
    buscar(EMPTY_FILTRO);
  }

  async function onRowToggle(e) {
    setExpandedRows(e.data);
    const nuevos = Object.keys(e.data).filter(id => !(id in detallePorRecibo));
    for (const id of nuevos) {
      const row = registros.find(r => r._id === id);
      if (!row) continue;
      try {
        const res = await api.getDetalleContribuciones(row.periodo, row.empleado, row.numero, columna);
        setDetallePorRecibo(prev => ({ ...prev, [id]: res.data.resultado }));
      } catch {
        setDetallePorRecibo(prev => ({ ...prev, [id]: [] }));
      }
    }
  }

  function rowExpansionTemplate(row) {
    const detalle = detallePorRecibo[row._id] ?? [];
    return (
      <div className="row-expansion">
        <DataTable value={detalle} size="small" stripedRows emptyMessage="Sin renglones">
          <Column field="concepto" header="Código" style={{ width: '90px' }} />
          <Column field="descripcion" header="Descripción" />
          <Column field="unidad" header="Unidades" style={{ width: '100px' }} />
          <Column body={c => money(c.importe)} header="Importe" style={{ width: '120px' }} />
        </DataTable>
      </div>
    );
  }

  const nombreTemplate = row => `${row.apellido ?? ''}${row.apellido && row.nombre ? ', ' : ''}${row.nombre ?? ''}`;
  const fechaTemplate = row =>
    row.fecha_recibo
      ? new Date(row.fecha_recibo).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
      : '—';

  const esContribucion = columna === 'CONTRIBUCION';
  const titulo = esContribucion ? 'Listado de Contribuciones' : 'Listado de Auxiliares';
  const icono = esContribucion ? 'fa-solid fa-building-columns' : 'fa-solid fa-list-check';

  return (
    <div className="page-liquidaciones">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className={icono} /> {titulo}
        </h2>
      </div>

      <div className="filtros-toolbar">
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
        <Filtros
          botones={
            <>
              <Button
                label="Buscar"
                icon="fa-solid fa-magnifying-glass"
                size="small"
                onClick={() => {
                  if (!filtro.periodo) {
                    toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Elegí un período' });
                    return;
                  }
                  buscar();
                }}
                loading={loading}
              />
              <Button
                label="Limpiar"
                icon="fa-solid fa-eraser"
                size="small"
                className="p-button-outlined"
                onClick={limpiarFiltros}
              />
            </>
          }
          valores={{
            legajo: filtro.legajo,
            convenio: filtro.convenio,
            categoria: filtro.categoria,
            grupo: filtro.grupo,
          }}
        >
          <div className="form-field">
            <label>Legajo</label>
            <FiltroTexto name="legajo" value={filtro.legajo} onChange={handleFiltroChange} />
          </div>
          <FiltrosEmpleado filtro={filtro} onChange={handleFiltroChange} />
        </Filtros>
      </div>

      <DataTable
        removableSort
        value={registros}
        loading={loading}
        size="small"
        stripedRows
        paginator={registros.length > 15}
        rows={15}
        paginatorRight={<span className="total-registros">Total: {registros.length} registros</span>}
        footer={
          registros.length > 0 && registros.length <= 15 ? (
            <div className="table-footer-right">
              <span className="total-registros">Total: {registros.length} registros</span>
            </div>
          ) : null
        }
        emptyMessage={
          filtro.periodo ? 'No hay registros para los filtros seleccionados' : 'Elegí un período para buscar registros'
        }
        expandedRows={expandedRows}
        onRowToggle={onRowToggle}
        rowExpansionTemplate={rowExpansionTemplate}
        dataKey="_id"
      >
        <Column expander style={{ width: '3rem' }} />
        <Column sortable field="legajo" header="Legajo" style={{ width: '90px' }} />
        <Column sortable sortField="apellido" body={nombreTemplate} header="Apellido y Nombre" />
        <Column sortable sortFunction={ordenarPeriodos} field="periodo" header="Período" style={{ width: '110px' }} />
        <Column sortable sortField="fecha" body={fechaTemplate} header="Fecha" style={{ width: '100px' }} />
        <Column
          sortable
          sortField="total"
          sortFunction={ordenarNumeros}
          body={r => money(r.total)}
          header={esContribucion ? 'Contribución' : 'Auxiliar'}
          style={{ width: '130px' }}
        />
        {esContribucion && (
          <Column
            sortable
            sortField="costo_laboral"
            sortFunction={ordenarNumeros}
            body={r => money(r.costo_laboral)}
            header="Costo Laboral"
            style={{ width: '130px' }}
          />
        )}
      </DataTable>
    </div>
  );
}
