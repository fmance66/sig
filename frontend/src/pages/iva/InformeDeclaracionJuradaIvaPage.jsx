import { useState, useEffect } from 'react';
import { Dropdown } from 'primereact/dropdown';
import * as api from '../../api/ivaInformes';
import * as periodosApi from '../../api/ivaPeriodos';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import BotonDescargarPdf from '../../components/BotonDescargarPdf';
import './iva.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { useRecordado } from '../../utils/useRecordado';

const money = v =>
  '$' +
  (v === null || v === undefined
    ? '0,00'
    : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

export default function InformeDeclaracionJuradaIvaPage() {
  const { empresa } = useEmpresa();
  const [periodos, setPeriodos] = useState([]);
  const [periodo, setPeriodo] = useRecordado('periodo', null);
  const [data, setData] = useState(null);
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
  }, [periodo]);

  async function buscar() {
    if (!periodo) {
      setData(null);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getDdjjIva({ empresa: empresa.id, periodo });
      setData(res.data.resultado);
    } catch {
      toast.current.show({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo obtener la Declaración Jurada de IVA',
      });
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  const periodoOptions = periodos.map(p => ({ label: p.periodo, value: p.periodo }));

  return (
    <div className="page-iva">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-file-contract" /> Declaración Jurada IVA
        </h2>
      </div>

      <div className="filtros-toolbar">
        <div className="form-field">
          <label>Período</label>
          <Dropdown
            value={periodo}
            options={periodoOptions}
            onChange={e => setPeriodo(e.value)}
            style={{ width: '150px' }}
          />
        </div>
        <BotonDescargarPdf
          url={api.getInformePdfUrl('ddjj', { empresa: empresa?.id, periodo })}
          disabled={loading || !data}
        />
      </div>

      {!data && !loading && (
        <p className="text-(--sig-texto-suave) text-[0.85rem]">
          {periodo ? 'No hay datos para el período seleccionado.' : 'Elegí un período.'}
        </p>
      )}

      {data && (
        <div className="ddjj-grid">
          <div className="ddjj-card">
            <div className="ddjj-card-label">Débito Fiscal (Ventas)</div>
            <div className="ddjj-card-value">{money(data.totalDebitoFiscal)}</div>
          </div>
          <div className="ddjj-card">
            <div className="ddjj-card-label">Crédito Fiscal (Compras)</div>
            <div className="ddjj-card-value">{money(data.totalCreditoFiscal)}</div>
          </div>
          <div className="ddjj-card ddjj-card--saldo">
            <div className="ddjj-card-label">Saldo Técnico</div>
            <div className="ddjj-card-value">{money(data.saldoTecnico)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
