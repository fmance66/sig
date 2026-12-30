import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dropdown } from 'primereact/dropdown';
import InformeFiltro, { FILTRO_VACIO } from './InformeFiltro';
import FiltroTexto from '../liquidaciones/FiltroTexto';
import { useEmpresa } from '../../../context/EmpresaContext';
import * as api from '../../../api/informes';
import BotonVolver from '../../../components/BotonVolver';
import './informes.css';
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

const ORDEN_OPTIONS = [
  { label: 'Empleado', value: 'empleado' },
  { label: 'Concepto', value: 'concepto' },
  { label: 'Período', value: 'periodo' },
];

export default function ConceptosPorReciboPage() {
  const { empresa } = useEmpresa();
  const [filtro, setFiltro] = useRecordado('filtro', { ...FILTRO_VACIO, concepto: '', orden: 'empleado' });
  const [consultado, setConsultado] = useRecordado('consultado', false);
  const [lineas, setLineas] = useState([]);
  const [loading, setLoading] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    setLineas([]);
  }, [empresa?.id]);

  // Al volver a la pantalla se repite la consulta que había quedado a la vista.
  useEffect(() => {
    if (consultado) buscar();
  }, []);

  async function buscar(f = filtro) {
    setConsultado(true);
    setLoading(true);
    try {
      const res = await api.getConceptosPorRecibo({ ...f, empresa: empresa?.id });
      setLineas(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo generar el informe' });
    } finally {
      setLoading(false);
    }
  }

  function limpiar() {
    const vacio = { ...FILTRO_VACIO, concepto: '', orden: 'empleado' };
    setFiltro(vacio);
    buscar(vacio);
  }

  const nombreTemplate = row => `${row.apellido ?? ''}${row.apellido && row.nombre ? ', ' : ''}${row.nombre ?? ''}`;

  const hasPaginator = lineas.length > 20;
  const totalRegistros = <span className="total-registros">Total: {lineas.length} registros</span>;
  const tableFooter =
    !hasPaginator && lineas.length > 0 ? <div className="table-footer-right">{totalRegistros}</div> : null;

  return (
    <div className="page-informes">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-receipt" /> Conceptos por Recibo
        </h2>
      </div>

      <InformeFiltro filtro={filtro} onChange={setFiltro} onBuscar={buscar} onLimpiar={limpiar} loading={loading}>
        <div className="form-field informe-toolbar-extra">
          <label>Concepto</label>
          <FiltroTexto
            name="concepto"
            value={filtro.concepto}
            onChange={e => setFiltro(prev => ({ ...prev, concepto: e.target.value }))}
          />
        </div>
        <div className="form-field informe-toolbar-extra">
          <label>Orden</label>
          <Dropdown
            value={filtro.orden}
            options={ORDEN_OPTIONS}
            onChange={e => setFiltro(prev => ({ ...prev, orden: e.value }))}
          />
        </div>
      </InformeFiltro>

      <DataTable
        removableSort
        value={lineas}
        loading={loading}
        paginator={hasPaginator}
        rows={20}
        rowsPerPageOptions={[20, 50, 100]}
        paginatorRight={totalRegistros}
        footer={tableFooter}
        size="small"
        stripedRows
        emptyMessage="Sin resultados para los filtros seleccionados"
      >
        <Column sortable field="legajo" header="Legajo" style={{ width: '90px' }} />
        <Column sortable sortField="apellido" body={nombreTemplate} header="Apellido y Nombre" />
        <Column sortable sortFunction={ordenarPeriodos} field="periodo" header="Período" style={{ width: '100px' }} />
        <Column sortable field="concepto" header="Concepto" style={{ width: '90px' }} />
        <Column sortable field="concepto_desc" header="Descripción" />
        <Column
          sortable
          sortField="unidad"
          sortFunction={ordenarNumeros}
          body={l => money(l.unidad)}
          header="Unidad"
          style={{ width: '100px' }}
        />
        <Column
          sortable
          sortField="remunerativo"
          sortFunction={ordenarNumeros}
          body={l => money(l.remunerativo)}
          header="Remunerativo"
          style={{ width: '120px' }}
        />
        <Column
          sortable
          sortField="no_remunerativo"
          sortFunction={ordenarNumeros}
          body={l => money(l.no_remunerativo)}
          header="No Remunerativo"
          style={{ width: '130px' }}
        />
        <Column
          sortable
          sortField="descuento"
          sortFunction={ordenarNumeros}
          body={l => money(l.descuento)}
          header="Descuento"
          style={{ width: '110px' }}
        />
      </DataTable>
    </div>
  );
}
