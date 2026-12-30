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
import { ordenarNumeros } from '../../utils/ordenarNumeros';

const money = v =>
  v === null || v === undefined
    ? '—'
    : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function InformeBalanceCentrosCostoPage() {
  const { empresa } = useEmpresa();
  const [ejercicios, setEjercicios] = useState([]);
  const [ejercicio, setEjercicio] = useRecordado('ejercicio', null);
  const [centros, setCentros] = useState([]);
  const [loading, setLoading] = useState(false);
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

  async function buscar() {
    if (!ejercicio) {
      setCentros([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getBalanceCentrosCosto({ empresa: empresa.id, ejercicio });
      setCentros(res.data.resultado);
    } catch {
      toast.current.show({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo obtener el Balance de Centros de Costo',
      });
    } finally {
      setLoading(false);
    }
  }

  const ejercicioOptions = [...ejercicios]
    .sort((a, b) => new Date(b.fecha_desde || 0) - new Date(a.fecha_desde || 0))
    .map(e => ({ label: `${e.id} - ${e.descripcion ?? ''}`, value: e.id }));

  return (
    <div className="page-contabilidad">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-scale-balanced" /> Balance de Centros de Costo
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
          url={api.getInformePdfUrl('balance-centros-costo', { empresa: empresa?.id, ejercicio })}
          disabled={loading || !centros.length}
        />
      </div>

      <DataTable
        removableSort
        value={centros}
        loading={loading}
        size="small"
        stripedRows
        emptyMessage={ejercicio ? 'No hay centros de costo registrados' : 'Elegí un ejercicio'}
      >
        <Column sortable field="centro_de_costo" header="Centro de Costo" style={{ width: '150px' }} />
        <Column sortable field="descripcion" header="Descripción" />
        <Column
          sortable
          sortField="saldo"
          sortFunction={ordenarNumeros}
          body={r => money(r.saldo)}
          header="Saldo"
          style={{ width: '150px' }}
        />
      </DataTable>
    </div>
  );
}
