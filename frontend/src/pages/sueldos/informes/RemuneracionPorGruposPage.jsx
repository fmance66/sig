import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dropdown } from 'primereact/dropdown';
import InformeFiltro, { FILTRO_VACIO } from './InformeFiltro';
import { AGRUPADO_POR_OPTIONS } from './dimensiones';
import { useEmpresa } from '../../../context/EmpresaContext';
import * as api from '../../../api/informes';
import BotonVolver from '../../../components/BotonVolver';
import './informes.css';
import { useNotificar } from '../../../context/NotificacionesContext';
import { useRecordado } from '../../../utils/useRecordado';
import { ordenarNumeros } from '../../../utils/ordenarNumeros';

const money = v =>
  v === null || v === undefined
    ? '—'
    : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fecha = v => (v ? new Date(v).toLocaleDateString('es-AR') : '—');

export default function RemuneracionPorGruposPage() {
  const { empresa } = useEmpresa();
  const [filtro, setFiltro] = useRecordado('filtro', { ...FILTRO_VACIO, agrupadoPor: 'proyecto' });
  const [consultado, setConsultado] = useRecordado('consultado', false);
  const [grupos, setGrupos] = useState([]);
  const [totales, setTotales] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expandedRows, setExpandedRows] = useState(null);
  const toast = useNotificar();

  useEffect(() => {
    setGrupos([]);
    setTotales(null);
  }, [empresa?.id]);

  // Al volver a la pantalla se repite la consulta que había quedado a la vista.
  useEffect(() => {
    if (consultado) buscar();
  }, []);

  async function buscar(f = filtro) {
    setConsultado(true);
    setLoading(true);
    try {
      const res = await api.getRemuneracionPorGrupos({ ...f, empresa: empresa?.id });
      setGrupos(res.data.resultado.grupos);
      setTotales(res.data.resultado.totales);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo generar el informe' });
    } finally {
      setLoading(false);
    }
  }

  function handleAgrupadoPorChange(e) {
    const nuevo = { ...filtro, agrupadoPor: e.value };
    setFiltro(nuevo);
    if (nuevo.periodo || grupos.length) buscar(nuevo);
  }

  function limpiar() {
    const vacio = { ...FILTRO_VACIO, agrupadoPor: 'proyecto' };
    setFiltro(vacio);
    buscar(vacio);
  }

  const nombreTemplate = row => `${row.apellido ?? ''}${row.apellido && row.nombre ? ', ' : ''}${row.nombre ?? ''}`;

  function detalleTemplate(grupo) {
    return (
      <div className="row-expansion">
        <DataTable value={grupo.items} size="small" stripedRows emptyMessage="Sin empleados">
          <Column field="legajo" header="Legajo" style={{ width: '90px' }} />
          <Column body={nombreTemplate} header="Empleado" />
          <Column field="periodo" header="Período" style={{ width: '100px' }} />
          <Column body={r => fecha(r.fecha_recibo)} header="Fecha" style={{ width: '100px' }} />
          <Column body={r => money(r.remunerativo)} header="Remunerativo" style={{ width: '120px' }} />
          <Column body={r => money(r.no_remunerativo)} header="No Remunerativo" style={{ width: '130px' }} />
          <Column body={r => money(r.descuento)} header="Descuento" style={{ width: '110px' }} />
          <Column body={r => money(r.sueldo_neto)} header="Sueldo Neto" style={{ width: '120px' }} />
        </DataTable>
      </div>
    );
  }

  return (
    <div className="page-informes">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-people-group" /> Remuneración por Grupos
        </h2>
      </div>

      <InformeFiltro
        filtro={filtro}
        onChange={setFiltro}
        onBuscar={buscar}
        onLimpiar={limpiar}
        loading={loading}
        principal={
          <div className="form-field informe-toolbar-extra">
            <label>Agrupado por</label>
            <Dropdown
              value={filtro.agrupadoPor}
              options={AGRUPADO_POR_OPTIONS}
              onChange={handleAgrupadoPorChange}
              disabled={loading}
            />
          </div>
        }
      />

      <DataTable
        removableSort
        value={grupos}
        loading={loading}
        expandedRows={expandedRows}
        onRowToggle={e => setExpandedRows(e.data)}
        rowExpansionTemplate={detalleTemplate}
        dataKey="id"
        size="small"
        stripedRows
        emptyMessage="Sin resultados para los filtros seleccionados"
        footer={
          totales && (
            <div className="table-footer-right gap-6!">
              <span className="total-registros">Total: {grupos.length} registros</span>
              <span className="font-bold text-(--sig-primario)">Total Remunerativo: {money(totales.remunerativo)}</span>
              <span className="font-bold text-(--sig-primario)">
                Total No Remunerativo: {money(totales.no_remunerativo)}
              </span>
              <span className="font-bold text-(--sig-primario)">Total Descuento: {money(totales.descuento)}</span>
              <span className="font-bold text-(--sig-primario)">Total Sueldo Neto: {money(totales.sueldo_neto)}</span>
            </div>
          )
        }
      >
        <Column expander style={{ width: '3rem' }} />
        <Column sortable field="id" header="Grupo" style={{ width: '120px' }} />
        <Column sortable field="descripcion" header="Descripción" />
        <Column
          sortable
          sortFunction={ordenarNumeros}
          field="empleados"
          header="N° Empleados"
          style={{ width: '120px' }}
        />
        <Column
          sortable
          sortField="totales.remunerativo"
          sortFunction={ordenarNumeros}
          body={g => money(g.totales.remunerativo)}
          header="Remunerativo"
          style={{ width: '120px' }}
        />
        <Column
          sortable
          sortField="totales.no_remunerativo"
          sortFunction={ordenarNumeros}
          body={g => money(g.totales.no_remunerativo)}
          header="No Remunerativo"
          style={{ width: '130px' }}
        />
        <Column
          sortable
          sortField="totales.descuento"
          sortFunction={ordenarNumeros}
          body={g => money(g.totales.descuento)}
          header="Descuento"
          style={{ width: '110px' }}
        />
        <Column
          sortable
          sortField="totales.sueldo_neto"
          sortFunction={ordenarNumeros}
          body={g => money(g.totales.sueldo_neto)}
          header="Sueldo Neto"
          style={{ width: '120px' }}
        />
      </DataTable>
    </div>
  );
}
