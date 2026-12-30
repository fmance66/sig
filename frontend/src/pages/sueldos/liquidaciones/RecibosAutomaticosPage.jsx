import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputSwitch } from 'primereact/inputswitch';
import * as api from '../../../api/liquidaciones';
import FiltroTexto from './FiltroTexto';
import Filtros from '../../../components/Filtros';
import BotonVolver from '../../../components/BotonVolver';
import PeriodoSelect from '../../../components/PeriodoSelect';
import { useEmpresa } from '../../../context/EmpresaContext';
import { olvidarPantalla } from '../../../utils/useRecordado';
import './liquidaciones.css';
import { useNotificar } from '../../../context/NotificacionesContext';

const EMPTY_FILTRO = { legajo: '', convenio: '', grupo: '', categoria: '', estado: '', provincia: '' };

export default function RecibosAutomaticosPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { empresa, recordados } = useEmpresa();
  const [periodo, setPeriodo] = useState(searchParams.get('periodo') || null);
  const [filtro, setFiltro] = useState(EMPTY_FILTRO);
  const [empleados, setEmpleados] = useState([]);
  const [seleccionados, setSeleccionados] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generando, setGenerando] = useState(false);
  const [saldoCero, setSaldoCero] = useState(false);
  const [conceptosIndividuales, setConceptosIndividuales] = useState(true);
  const toast = useNotificar();

  useEffect(() => {
    if (empresa) buscar();
  }, [empresa?.id]);

  async function buscar(f = filtro, p = periodo) {
    if (!p) {
      setEmpleados([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getEmpleadosCandidatos({ ...f, empresa: empresa?.id });
      setEmpleados(res.data.resultado);
      setSeleccionados([]);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron obtener los empleados' });
    } finally {
      setLoading(false);
    }
  }

  function handleFiltroChange(e) {
    const { name, value } = e.target;
    setFiltro(prev => ({ ...prev, [name]: value }));
  }

  function handlePeriodoChange(e) {
    const nuevo = e.value || null;
    setPeriodo(nuevo);
    buscar(filtro, nuevo);
  }

  function limpiarFiltros() {
    setPeriodo(null);
    setFiltro(EMPTY_FILTRO);
    buscar(EMPTY_FILTRO, null);
  }

  async function handleGenerar() {
    if (!periodo) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Elegí un período' });
      return;
    }
    if (!seleccionados.length) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Seleccioná al menos un empleado' });
      return;
    }
    setGenerando(true);
    try {
      const res = await api.generarRecibosAutomaticos({
        periodo,
        empresa: empresa?.id,
        empleados: seleccionados.map(e => e.id),
        conceptosIndividuales,
        saldoCero,
      });
      const r = res.data.resultado;
      toast.current.show({
        severity: 'success',
        summary: 'Recibos generados',
        detail: `Creados: ${r.creados} · Actualizados: ${r.actualizados} · Omitidos: ${r.omitidos} · Errores: ${r.errores.length}`,
        life: 6000,
      });
      if (!r.errores.length) {
        const url = `/sueldos/liquidaciones/recibos?periodo=${encodeURIComponent(periodo)}`;
        olvidarPantalla(recordados, url);
        navigate(url);
      }
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'No se pudieron generar los recibos';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setGenerando(false);
    }
  }

  return (
    <div className="page-liquidaciones">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-bolt" /> Crear Recibos de Forma Automática
        </h2>
      </div>

      <div className="filtros-toolbar">
        <div className="form-field">
          <label>
            Período <span className="required">*</span>
          </label>
          <PeriodoSelect
            value={periodo}
            onChange={handlePeriodoChange}
            disabled={loading}
            empresa={empresa?.id}
            style={{ width: '340px' }}
          />
        </div>
        <Filtros
          botones={
            <>
              <Button
                label="Buscar"
                icon="fa-solid fa-magnifying-glass"
                size="small"
                onClick={() => {
                  if (!periodo) {
                    toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Elegí un período' });
                    return;
                  }
                  buscar();
                }}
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
            <label>Legajo</label>
            <FiltroTexto name="legajo" value={filtro.legajo} onChange={handleFiltroChange} />
          </div>
          <div className="form-field">
            <label>Convenio</label>
            <FiltroTexto name="convenio" value={filtro.convenio} onChange={handleFiltroChange} />
          </div>
          <div className="form-field">
            <label>Categoría</label>
            <FiltroTexto name="categoria" value={filtro.categoria} onChange={handleFiltroChange} />
          </div>
          <div className="form-field">
            <label>Grupo</label>
            <FiltroTexto name="grupo" value={filtro.grupo} onChange={handleFiltroChange} />
          </div>
          <div className="form-field">
            <label>Provincia</label>
            <FiltroTexto name="provincia" value={filtro.provincia} onChange={handleFiltroChange} />
          </div>
        </Filtros>
      </div>

      <div className="candidatos-actions">
        <div className="flex gap-6 items-center">
          <div className="form-field form-field--checkbox">
            <InputSwitch checked={saldoCero} onChange={e => setSaldoCero(e.value)} />
            <label className="ml-[0.4rem]">Saldo Cero</label>
          </div>
          <div className="form-field form-field--checkbox">
            <InputSwitch checked={conceptosIndividuales} onChange={e => setConceptosIndividuales(e.value)} />
            <label className="ml-[0.4rem]">Conceptos Individuales</label>
          </div>
        </div>
        <Button
          label={`Generar (${seleccionados.length})`}
          icon="fa-solid fa-bolt"
          size="small"
          onClick={handleGenerar}
          loading={generando}
          disabled={!seleccionados.length}
        />
      </div>

      <DataTable
        value={empleados}
        loading={loading}
        selection={seleccionados}
        onSelectionChange={e => setSeleccionados(e.value)}
        dataKey="id"
        size="small"
        stripedRows
        emptyMessage={periodo ? 'Buscá empleados para generar sus recibos' : 'Elegí un período para buscar empleados'}
        paginator={empleados.length > 15}
        rows={15}
        paginatorRight={<span className="total-registros">Total: {empleados.length} registros</span>}
        footer={
          empleados.length > 0 && empleados.length <= 15 ? (
            <div className="table-footer-right">
              <span className="total-registros">Total: {empleados.length} registros</span>
            </div>
          ) : null
        }
      >
        <Column selectionMode="multiple" style={{ width: '3rem' }} />
        <Column field="legajo" header="Legajo" sortable style={{ width: '90px' }} />
        <Column
          body={e => `${e.apellido ?? ''}${e.apellido && e.nombre ? ', ' : ''}${e.nombre ?? ''}`}
          header="Apellido y Nombre"
          sortable
          sortField="apellido"
        />
        <Column field="grupo" header="Grupo" style={{ width: '110px' }} />
        <Column field="tarea" header="Tarea" />
        <Column field="lugar_trabajo" header="Lugar" />
        <Column field="convenio" header="Convenio" style={{ width: '130px' }} />
        <Column field="categoria" header="Categoría" style={{ width: '130px' }} />
      </DataTable>
    </div>
  );
}
