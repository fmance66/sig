import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import * as api from '../../api/informesContables';
import * as ejerciciosApi from '../../api/ejercicios';
import { useEmpresa } from '../../context/EmpresaContext';
import Filtros from '../../components/Filtros';
import BotonVolver from '../../components/BotonVolver';
import BotonDescargarPdf from '../../components/BotonDescargarPdf';
import './contabilidad.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { useRecordado } from '../../utils/useRecordado';
import { ordenarNumeros } from '../../utils/ordenarNumeros';

const money = v =>
  v === null || v === undefined
    ? '—'
    : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const EMPTY_FILTRO = { cuenta: '', leyenda: '' };

export default function InformeMayorCuentasPage() {
  const { empresa } = useEmpresa();
  const [ejercicios, setEjercicios] = useState([]);
  const [ejercicio, setEjercicio] = useRecordado('ejercicio', null);
  const [filtro, setFiltro] = useRecordado('filtro', EMPTY_FILTRO);
  // El de la última búsqueda: el PDF sale con lo que muestra la grilla, no con lo que se está escribiendo.
  const [filtroAplicado, setFiltroAplicado] = useState(EMPTY_FILTRO);
  const [cuentas, setCuentas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expandedRows, setExpandedRows] = useState(null);
  const toast = useNotificar();

  useEffect(() => {
    if (!empresa) return;
    ejerciciosApi
      .getEjercicios(empresa.id)
      .then(res => {
        const lista = res.data.resultado;
        setEjercicios(lista);
        const masReciente = [...lista].sort((a, b) => new Date(b.fecha_desde || 0) - new Date(a.fecha_desde || 0))[0];
        const activo = lista.find(e => e.estado === 'ACTIVO') || masReciente || null;
        setEjercicio(actual => (lista.some(e => e.id === actual) ? actual : (activo?.id ?? null)));
      })
      .catch(() => setEjercicios([]));
  }, [empresa?.id]);

  useEffect(() => {
    if (ejercicio) buscar();
  }, [ejercicio]);

  function handleFiltroChange(e) {
    const { name, value } = e.target;
    setFiltro(prev => ({ ...prev, [name]: value }));
  }

  async function buscar(f = filtro) {
    if (!ejercicio) {
      setCuentas([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getMayorCuentas({ empresa: empresa.id, ejercicio, cuenta: f.cuenta, leyenda: f.leyenda });
      setCuentas(res.data.resultado);
      setFiltroAplicado(f);
      setExpandedRows(null);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo obtener el Mayor de Cuentas' });
    } finally {
      setLoading(false);
    }
  }

  function limpiarFiltros() {
    setFiltro(EMPTY_FILTRO);
    buscar(EMPTY_FILTRO);
  }

  function rowExpansionTemplate(row) {
    return (
      <div className="row-expansion">
        <DataTable value={row.movimientos} size="small" stripedRows emptyMessage="Sin movimientos">
          <Column body={m => new Date(m.fecha).toLocaleDateString('es-AR')} header="Fecha" style={{ width: '110px' }} />
          <Column field="numero" header="Asiento" style={{ width: '90px' }} />
          <Column field="leyenda" header="Leyenda" />
          <Column body={m => money(m.debe)} header="Debe" style={{ width: '130px' }} />
          <Column body={m => money(m.haber)} header="Haber" style={{ width: '130px' }} />
          <Column body={m => money(m.saldoAcumulado)} header="Saldo Acumulado" style={{ width: '150px' }} />
        </DataTable>
      </div>
    );
  }

  const ejercicioOptions = [...ejercicios]
    .sort((a, b) => new Date(b.fecha_desde || 0) - new Date(a.fecha_desde || 0))
    .map(e => ({ label: `${e.id} - ${e.descripcion ?? ''}`, value: e.id }));

  return (
    <div className="page-contabilidad">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-book" /> Mayor de Cuentas
        </h2>
      </div>

      <div className="filtros-toolbar">
        <div className="form-field">
          <label>Ejercicio</label>
          <Dropdown
            value={ejercicio}
            options={ejercicioOptions}
            onChange={e => setEjercicio(e.value)}
            style={{ width: '374px' }}
          />
        </div>
        <BotonDescargarPdf
          url={api.getInformePdfUrl('mayor-cuentas', { empresa: empresa?.id, ejercicio, ...filtroAplicado })}
          disabled={loading || !cuentas.length}
        />
        <Filtros
          botones={
            <>
              <Button
                label="Buscar"
                icon="fa-solid fa-magnifying-glass"
                size="small"
                onClick={() => buscar()}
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
          valores={filtro}
        >
          <div className="form-field">
            <label>Cuenta</label>
            <InputText name="cuenta" value={filtro.cuenta} onChange={handleFiltroChange} />
          </div>
          <div className="form-field">
            <label>Leyenda</label>
            <InputText name="leyenda" value={filtro.leyenda} onChange={handleFiltroChange} />
          </div>
        </Filtros>
      </div>

      <DataTable
        removableSort
        value={cuentas}
        loading={loading}
        size="small"
        stripedRows
        paginator={cuentas.length > 15}
        rows={15}
        paginatorRight={<span className="total-registros">Total: {cuentas.length} registros</span>}
        emptyMessage={ejercicio ? 'No hay movimientos para los filtros seleccionados' : 'Elegí un ejercicio'}
        expandedRows={expandedRows}
        onRowToggle={e => setExpandedRows(e.data)}
        rowExpansionTemplate={rowExpansionTemplate}
        dataKey="cuenta"
      >
        <Column expander style={{ width: '3rem' }} />
        <Column sortable field="cuenta" header="Cuenta" style={{ width: '110px' }} />
        <Column sortable field="descripcion" header="Descripción de Cuenta" />
        <Column
          sortable
          sortField="debe"
          sortFunction={ordenarNumeros}
          body={r => money(r.debe)}
          header="Debe"
          style={{ width: '140px' }}
        />
        <Column
          sortable
          sortField="haber"
          sortFunction={ordenarNumeros}
          body={r => money(r.haber)}
          header="Haber"
          style={{ width: '140px' }}
        />
        <Column
          sortable
          sortField="saldo"
          sortFunction={ordenarNumeros}
          body={r => money(r.saldo)}
          header="Saldo"
          style={{ width: '140px' }}
        />
      </DataTable>
    </div>
  );
}
