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

// Un comprobante puede tener más de una: "10.5 21" -> "10,5% / 21%".
const alicuotasTemplate = r =>
  r.alicuotas
    ? r.alicuotas
        .split(' ')
        .map(a => `${a.replace('.', ',')}%`)
        .join(' / ')
    : '—';

export default function InformeLibroIvaPage() {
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
      const res = await api.getLibroIva({ modulo, empresa: empresa.id, periodo });
      setFilas(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo obtener el Libro de IVA' });
    } finally {
      setLoading(false);
    }
  }

  const fechaTemplate = row => (row.fecha ? new Date(row.fecha).toLocaleDateString('es-AR') : '—');
  const periodoOptions = periodos.map(p => ({ label: p.periodo, value: p.periodo }));

  return (
    <div className="page-iva">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-book" /> Libro de IVA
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
          url={api.getInformePdfUrl('libro', { modulo, empresa: empresa?.id, periodo })}
          disabled={loading || !filas.length}
        />
      </div>

      <DataTable
        removableSort
        value={filas}
        loading={loading}
        size="small"
        stripedRows
        paginator={filas.length > 20}
        rows={20}
        paginatorRight={<span className="total-registros">Total: {filas.length} registros</span>}
        emptyMessage={periodo ? 'No hay comprobantes para el período seleccionado' : 'Elegí un período'}
      >
        <Column field="fecha" body={fechaTemplate} header="Fecha" sortable style={{ width: '110px' }} />
        <Column
          field="tipo_descripcion"
          body={r => r.tipo_descripcion ?? r.tipo}
          header="Tipo"
          sortable
          style={{ width: '150px' }}
        />
        <Column field="comprobante" header="Comprobante" sortable style={{ width: '170px', whiteSpace: 'nowrap' }} />
        <Column field="razon_social" header="Razón Social" sortable />
        <Column field="numero_documento" header="CUIT" sortable style={{ width: '130px' }} />
        <Column
          field="neto"
          body={r => money(r.neto)}
          header="Neto"
          sortable
          sortFunction={ordenarNumeros}
          style={{ width: '110px' }}
        />
        <Column field="alicuotas" body={alicuotasTemplate} header="Alícuota" sortable style={{ width: '110px' }} />
        <Column
          field="iva"
          body={r => money(r.iva)}
          header="IVA"
          sortable
          sortFunction={ordenarNumeros}
          style={{ width: '110px' }}
        />
        <Column
          field="exento"
          body={r => money(r.exento)}
          header="Exento"
          sortable
          sortFunction={ordenarNumeros}
          style={{ width: '110px' }}
        />
      </DataTable>
    </div>
  );
}
