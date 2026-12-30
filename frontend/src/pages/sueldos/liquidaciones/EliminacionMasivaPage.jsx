import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { RadioButton } from 'primereact/radiobutton';
import { confirmDialog } from 'primereact/confirmdialog';
import * as api from '../../../api/liquidaciones';
import { useInvalidarLiquidaciones } from '../../../api/liquidaciones';
import FiltroTexto from './FiltroTexto';
import FiltrosEmpleado from './FiltrosEmpleado';
import Filtros from '../../../components/Filtros';
import PeriodoSelect from '../../../components/PeriodoSelect';
import BotonVolver from '../../../components/BotonVolver';
import { useEmpresa } from '../../../context/EmpresaContext';
import './liquidaciones.css';
import { useNotificar } from '../../../context/NotificacionesContext';
import { ordenarPorFecha } from '../../../utils/ordenarPorFecha';
import { ordenarNumeros } from '../../../utils/ordenarNumeros';

// El período es un nombre ("Agosto 2026", "2do SAC 2019"): por texto queda alfabético.
const ordenarPeriodos = ordenarPorFecha('periodo_fecha');

const money = v =>
  v === null || v === undefined
    ? '—'
    : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const EMPTY_FILTRO = { periodo: '', legajo: '', convenio: '', categoria: '', grupo: '' };

export default function EliminacionMasivaPage() {
  const { empresa } = useEmpresa();
  const invalidarLiquidaciones = useInvalidarLiquidaciones();
  const [filtro, setFiltro] = useState(EMPTY_FILTRO);
  const [modo, setModo] = useState('recibos'); // 'recibos' | 'liquidacion'
  const [registros, setRegistros] = useState([]);
  // Lo que se buscó por última vez: la acción se aplica a lo que muestra la grilla, no a lo que se está escribiendo.
  const [aplicado, setAplicado] = useState(EMPTY_FILTRO);
  const [loading, setLoading] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    setRegistros([]);
  }, [empresa?.id]);

  function handleFiltroChange(e) {
    const { name, value } = e.target;
    setFiltro(prev => ({ ...prev, [name]: value }));
  }

  function handlePeriodoChange(e) {
    const nuevo = { ...filtro, periodo: e.value || '' };
    setFiltro(nuevo);
    if (nuevo.periodo) buscar(nuevo);
    else setRegistros([]);
  }

  function limpiarFiltros() {
    setFiltro(EMPTY_FILTRO);
    setRegistros([]);
  }

  async function buscar(f = filtro) {
    setLoading(true);
    try {
      const buscado = { ...f, empresa: empresa?.id };
      const res = await api.getRecibos(buscado);
      setRegistros(res.data.resultado);
      setAplicado(buscado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo obtener la vista previa' });
    } finally {
      setLoading(false);
    }
  }

  function handleEliminar() {
    if (!registros.length) {
      toast.current.show({
        severity: 'warn',
        summary: 'Atención',
        detail: 'No hay recibos para eliminar con este filtro',
      });
      return;
    }
    const mensaje =
      modo === 'liquidacion'
        ? `Se eliminarán todos los recibos de esta empresa en el período "${aplicado.periodo}" (el período en sí solo se borra si ninguna otra empresa le quedó recibos ahí). ¿Confirma?`
        : `Se eliminarán ${registros.length} recibo(s) que matchean el filtro. La liquidación se mantiene. ¿Confirma?`;

    if (modo === 'liquidacion' && !aplicado.periodo.trim()) {
      toast.current.show({
        severity: 'warn',
        summary: 'Atención',
        detail: 'Para eliminar la liquidación completa indicá un período exacto',
      });
      return;
    }

    confirmDialog({
      message: mensaje,
      header: 'Confirmar eliminación masiva',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        setEliminando(true);
        try {
          if (modo === 'liquidacion') {
            await api.deleteLiquidacion(aplicado.periodo, aplicado.empresa);
            invalidarLiquidaciones(aplicado.empresa);
          } else {
            await api.deleteRecibosMasivo(aplicado);
          }
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Eliminación realizada' });
          setRegistros([]);
        } catch (err) {
          const msg = err.response?.data?.mensaje || 'No se pudo completar la eliminación';
          toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
        } finally {
          setEliminando(false);
        }
      },
    });
  }

  const nombreTemplate = row => `${row.apellido ?? ''}${row.apellido && row.nombre ? ', ' : ''}${row.nombre ?? ''}`;

  return (
    <div className="page-liquidaciones">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-triangle-exclamation" /> Eliminación Masiva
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
                label="Vista previa"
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

      <div className="candidatos-actions">
        <div className="flex gap-6 items-center">
          <div className="form-field form-field--checkbox">
            <RadioButton
              inputId="modoRecibos"
              value="recibos"
              onChange={e => setModo(e.value)}
              checked={modo === 'recibos'}
            />
            <label className="ml-[0.4rem]" htmlFor="modoRecibos">
              Solo recibos
            </label>
          </div>
          <div className="form-field form-field--checkbox">
            <RadioButton
              inputId="modoLiquidacion"
              value="liquidacion"
              onChange={e => setModo(e.value)}
              checked={modo === 'liquidacion'}
            />
            <label className="ml-[0.4rem]" htmlFor="modoLiquidacion">
              Liquidación completa (requiere período exacto)
            </label>
          </div>
        </div>
        <Button
          label="Eliminar"
          icon="fa-solid fa-trash"
          size="small"
          className="p-button-danger"
          onClick={handleEliminar}
          loading={eliminando}
        />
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
        emptyMessage="Usá 'Vista previa' para ver qué se va a eliminar"
      >
        <Column sortable field="legajo" header="Legajo" style={{ width: '90px' }} />
        <Column sortable sortField="apellido" body={nombreTemplate} header="Apellido y Nombre" />
        <Column sortable sortFunction={ordenarPeriodos} field="periodo" header="Período" style={{ width: '110px' }} />
        <Column
          sortable
          sortField="sueldo_neto"
          sortFunction={ordenarNumeros}
          body={r => money(r.sueldo_neto)}
          header="Sueldo Neto"
          style={{ width: '120px' }}
        />
      </DataTable>
    </div>
  );
}
