import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dropdown } from 'primereact/dropdown';
import * as api from '../../api/informesContables';
import * as ejerciciosApi from '../../api/ejercicios';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import BotonDescargarPdf from '../../components/BotonDescargarPdf';
import './contabilidad.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { useRecordado } from '../../utils/useRecordado';

const money = v =>
  v === null || v === undefined
    ? '—'
    : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const PERIODO_OPTIONS = [
  { label: 'Mensual', value: 'mensual' },
  { label: 'Trimestral', value: 'trimestral' },
  { label: 'Anual', value: 'anual' },
];

export default function InformeLibroDiarioAcumuladoPage() {
  const { empresa } = useEmpresa();
  const [ejercicios, setEjercicios] = useState([]);
  const [ejercicio, setEjercicio] = useRecordado('ejercicio', null);
  const [periodo, setPeriodo] = useRecordado('periodo', 'mensual');
  const [grupos, setGrupos] = useState([]);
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
  }, [ejercicio, periodo]);

  async function buscar() {
    if (!ejercicio) {
      setGrupos([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getLibroDiarioAcumulado({ empresa: empresa.id, ejercicio, periodo });
      setGrupos(res.data.resultado);
      setExpandedRows(null);
    } catch {
      toast.current.show({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo obtener el Libro Diario Acumulado',
      });
    } finally {
      setLoading(false);
    }
  }

  function rowExpansionTemplate(row) {
    return (
      <div className="row-expansion">
        <DataTable value={row.cuentas} size="small" stripedRows emptyMessage="Sin movimientos">
          <Column field="cuenta" header="Cuenta" style={{ width: '110px' }} />
          <Column field="descripcion" header="Descripción" />
          <Column body={c => money(c.debe)} header="Debe" style={{ width: '130px' }} />
          <Column body={c => money(c.haber)} header="Haber" style={{ width: '130px' }} />
          <Column body={c => money(c.debeAcumulado)} header="Debe Acumulado" style={{ width: '140px' }} />
          <Column body={c => money(c.haberAcumulado)} header="Haber Acumulado" style={{ width: '140px' }} />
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
          <i className="fa-solid fa-layer-group" /> Libro Diario Acumulado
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
        <div className="form-field">
          <label>Agrupar por</label>
          <Dropdown
            value={periodo}
            options={PERIODO_OPTIONS}
            onChange={e => setPeriodo(e.value)}
            style={{ width: '160px' }}
          />
        </div>
        <BotonDescargarPdf
          url={api.getInformePdfUrl('libro-diario-acumulado', { empresa: empresa?.id, ejercicio, periodo })}
          disabled={loading || !grupos.length}
        />
      </div>

      <DataTable
        value={grupos}
        loading={loading}
        size="small"
        stripedRows
        emptyMessage={ejercicio ? 'No hay movimientos en este ejercicio' : 'Elegí un ejercicio'}
        expandedRows={expandedRows}
        onRowToggle={e => setExpandedRows(e.data)}
        rowExpansionTemplate={rowExpansionTemplate}
        dataKey="periodo"
      >
        <Column expander style={{ width: '3rem' }} />
        <Column field="etiqueta" header="Período" style={{ width: '160px' }} />
        <Column body={r => money(r.saldo)} header="Saldo" style={{ width: '150px' }} />
        <Column body={r => money(r.saldoAcumulado)} header="Saldo Acumulado" style={{ width: '150px' }} />
      </DataTable>
    </div>
  );
}
