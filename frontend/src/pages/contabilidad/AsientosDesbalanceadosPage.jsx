import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import * as api from '../../api/asientos';
import { useEjercicioSeleccionado } from '../../api/ejercicios';
import { useCuentas } from '../../api/cuentas';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import AsientoDialog from './AsientoDialog';
import './contabilidad.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { ordenarNumeros } from '../../utils/ordenarNumeros';

const money = v =>
  v === null || v === undefined
    ? '—'
    : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const SIN_CUENTAS = [];

const diferencia = row => (Number(row.debe) || 0) - (Number(row.haber) || 0);
const ordenarPorDiferencia = ({ data, order }) => [...data].sort((a, b) => order * (diferencia(a) - diferencia(b)));

export default function AsientosDesbalanceadosPage() {
  const { empresa } = useEmpresa();
  const { ejercicios, ejercicio, setEjercicio } = useEjercicioSeleccionado(empresa?.id, { recordar: true });
  const [asientos, setAsientos] = useState([]);
  const { data: cuentas = SIN_CUENTAS } = useCuentas(empresa?.id, { errorMessage: null });
  const [loading, setLoading] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [asientoEditando, setAsientoEditando] = useState(null);
  const toast = useNotificar();

  useEffect(() => {
    if (ejercicio) buscar();
  }, [ejercicio]);

  async function buscar() {
    if (!ejercicio) {
      setAsientos([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getDesbalanceados({ empresa: empresa.id, ejercicio });
      setAsientos(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo obtener el listado' });
    } finally {
      setLoading(false);
    }
  }

  function handleSaved() {
    setDialogVisible(false);
    buscar();
  }

  const fechaTemplate = row => (row.fecha ? new Date(row.fecha).toLocaleDateString('es-AR') : '—');
  const diferenciaTemplate = row => money(diferencia(row));

  const accionesTemplate = row => (
    <div className="acciones-col">
      <Button
        icon="fa-solid fa-pen"
        className="p-button-text p-button-sm"
        tooltip="Corregir"
        tooltipOptions={{ position: 'top' }}
        onClick={() => {
          setAsientoEditando(row);
          setDialogVisible(true);
        }}
      />
    </div>
  );

  const ejercicioOptions = [...ejercicios]
    .sort((a, b) => new Date(b.fecha_desde || 0) - new Date(a.fecha_desde || 0))
    .map(e => ({ label: `${e.id} - ${e.descripcion ?? ''}`, value: e.id }));

  return (
    <div className="page-contabilidad">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-scale-unbalanced" /> Asientos Desbalanceados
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
      </div>

      <DataTable
        removableSort
        value={asientos}
        loading={loading}
        size="small"
        stripedRows
        paginator={asientos.length > 15}
        rows={15}
        paginatorRight={<span className="total-registros">Total: {asientos.length} registros</span>}
        emptyMessage={ejercicio ? 'No hay asientos desbalanceados en este ejercicio' : 'Elegí un ejercicio'}
      >
        <Column sortable field="numero" header="Asiento" style={{ width: '100px' }} />
        <Column sortable sortField="fecha" body={fechaTemplate} header="Fecha" style={{ width: '110px' }} />
        <Column sortable field="leyenda" header="Leyenda" />
        <Column
          sortable
          sortField="debe"
          sortFunction={ordenarNumeros}
          body={r => money(r.debe)}
          header="Debe"
          style={{ width: '130px' }}
        />
        <Column
          sortable
          sortField="haber"
          sortFunction={ordenarNumeros}
          body={r => money(r.haber)}
          header="Haber"
          style={{ width: '130px' }}
        />
        <Column
          sortable
          sortField="diferencia"
          sortFunction={ordenarPorDiferencia}
          body={diferenciaTemplate}
          header="Diferencia"
          style={{ width: '130px' }}
        />
        <Column
          body={accionesTemplate}
          header="Acciones"
          alignHeader="center"
          style={{ width: '90px', textAlign: 'center' }}
        />
      </DataTable>

      <AsientoDialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        onSaved={handleSaved}
        empresa={empresa?.id}
        ejercicio={ejercicios.find(e => e.id === ejercicio)}
        asiento={asientoEditando}
        cuentas={cuentas}
        toast={toast}
      />
    </div>
  );
}
