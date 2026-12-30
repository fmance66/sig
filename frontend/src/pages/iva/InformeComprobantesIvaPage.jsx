import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dropdown } from 'primereact/dropdown';
import * as api from '../../api/ivaInformes';
import * as periodosApi from '../../api/ivaPeriodos';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import BotonDescargarPdf from '../../components/BotonDescargarPdf';
import './iva.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { useRecordado } from '../../utils/useRecordado';
import { ordenarNumeros } from '../../utils/ordenarNumeros';

const MODULO_OPTIONS = [
  { label: 'Compra', value: 'COMPRA' },
  { label: 'Venta', value: 'VENTA' },
];

const money = v =>
  v === null || v === undefined
    ? '—'
    : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function InformeComprobantesIvaPage() {
  const { empresa } = useEmpresa();
  const [periodos, setPeriodos] = useState([]);
  const [modulo, setModulo] = useRecordado('modulo', 'COMPRA');
  const [periodo, setPeriodo] = useRecordado('periodo', null);
  const [filas, setFilas] = useState([]);
  const [loading, setLoading] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    if (!empresa) return;
    periodosApi
      .getPeriodos(empresa.id)
      .then(res => {
        const lista = res.data.resultado;
        setPeriodos(lista);
        const activo = lista.find(p => p.estado === 'ACTIVA') || lista[0] || null;
        setPeriodo(actual => (lista.some(p => p.periodo === actual) ? actual : (activo?.periodo ?? null)));
      })
      .catch(() => setPeriodos([]));
  }, [empresa?.id]);

  useEffect(() => {
    if (periodo) buscar();
  }, [periodo, modulo]);

  async function buscar() {
    if (!periodo) {
      setFilas([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getComprobantesIva({ modulo, empresa: empresa.id, periodo });
      setFilas(res.data.resultado);
    } catch {
      toast.current.show({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo obtener el Informe de Comprobantes',
      });
    } finally {
      setLoading(false);
    }
  }

  const periodoOptions = periodos.map(p => ({ label: p.periodo, value: p.periodo }));
  const totalizar = campo => filas.reduce((acc, f) => acc + (Number(f[campo]) || 0), 0);

  return (
    <div className="page-iva">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-file-invoice" /> Informe de Comprobantes
        </h2>
      </div>

      <div className="filtros-toolbar">
        <div className="form-field">
          <label>Módulo</label>
          <Dropdown
            value={modulo}
            options={MODULO_OPTIONS}
            onChange={e => setModulo(e.value)}
            style={{ width: '150px' }}
          />
        </div>
        <div className="form-field">
          <label>Período</label>
          <Dropdown
            value={periodo}
            options={periodoOptions}
            onChange={e => setPeriodo(e.value)}
            style={{ width: '200px' }}
          />
        </div>
        <BotonDescargarPdf
          url={api.getInformePdfUrl('comprobantes', { modulo, empresa: empresa?.id, periodo })}
          disabled={loading || !filas.length}
        />
      </div>

      <DataTable
        removableSort
        value={filas}
        loading={loading}
        size="small"
        stripedRows
        emptyMessage={periodo ? 'No hay comprobantes para el período seleccionado' : 'Elegí un período'}
        footer={
          filas.length > 0 && (
            <div className="flex justify-end gap-8 font-bold text-[0.82rem]">
              <span>Comprobantes: {totalizar('comprobantes')}</span>
              <span>Neto: {money(totalizar('neto'))}</span>
              <span>IVA: {money(totalizar('iva'))}</span>
              <span>Total: {money(totalizar('total'))}</span>
            </div>
          )
        }
      >
        <Column field="tipo_descripcion" header="Tipo de Comprobante" sortable />
        <Column field="comprobantes" header="Cant." sortable sortFunction={ordenarNumeros} style={{ width: '90px' }} />
        <Column
          field="neto"
          body={r => money(r.neto)}
          header="Neto"
          sortable
          sortFunction={ordenarNumeros}
          style={{ width: '130px' }}
        />
        <Column
          field="exento"
          body={r => money(r.exento)}
          header="Exento"
          sortable
          sortFunction={ordenarNumeros}
          style={{ width: '130px' }}
        />
        <Column
          field="nogravado"
          body={r => money(r.nogravado)}
          header="No Gravado"
          sortable
          sortFunction={ordenarNumeros}
          style={{ width: '130px' }}
        />
        <Column
          field="iva"
          body={r => money(r.iva)}
          header="IVA"
          sortable
          sortFunction={ordenarNumeros}
          style={{ width: '130px' }}
        />
        <Column
          field="total"
          body={r => money(r.total)}
          header="Total"
          sortable
          sortFunction={ordenarNumeros}
          style={{ width: '130px' }}
        />
      </DataTable>
    </div>
  );
}
