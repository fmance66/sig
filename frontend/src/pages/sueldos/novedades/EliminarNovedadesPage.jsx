import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { confirmDialog } from 'primereact/confirmdialog';
import * as api from '../../../api/novedades';
import { useCatalogo } from '../../../api/catalogo';
import { useEmpleados } from '../../../api/empleados';
import { toIsoDate } from '../../../utils/dates';
import Filtros from '../../../components/Filtros';
import BotonVolver from '../../../components/BotonVolver';
import { useEmpresa } from '../../../context/EmpresaContext';
import { useNotificar } from '../../../context/NotificacionesContext';

const SIN_DATOS = [];
const EMPTY_FILTRO = { empleado: null, tipoNovedad: null };

export default function EliminarNovedadesPage() {
  const { empresa } = useEmpresa();
  const [filtro, setFiltro] = useState(EMPTY_FILTRO);
  const { data: empleados = SIN_DATOS } = useEmpleados(empresa?.id, undefined, { errorMessage: null });
  const { data: tipos = SIN_DATOS } = useCatalogo('/tipos-novedad', { errorMessage: null });
  const [fecha, setFecha] = useState(null);
  const [registros, setRegistros] = useState([]);
  // Lo que se buscó por última vez: la acción se aplica a lo que muestra la grilla, no a lo que se está escribiendo.
  const [aplicado, setAplicado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    setFiltro(EMPTY_FILTRO);
    setRegistros([]);
  }, [empresa?.id]);

  function handleFiltroChange(e) {
    const { name, value } = e.target;
    setFiltro(prev => ({ ...prev, [name]: value }));
  }

  function handleFechaChange(e) {
    setFecha(e.value);
    if (e.value) buscar(e.value);
    else setRegistros([]);
  }

  function limpiarFiltros() {
    setFiltro(EMPTY_FILTRO);
    setFecha(null);
    setRegistros([]);
  }

  async function buscar(f = fecha) {
    setLoading(true);
    try {
      const buscado = { ...filtro, fecha: toIsoDate(f), empresa: empresa?.id };
      const res = await api.getNovedadesList(buscado);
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
        detail: 'No hay novedades para eliminar con este filtro',
      });
      return;
    }
    confirmDialog({
      message: `Se eliminarán ${registros.length} novedad(es) que matchean el filtro. ¿Confirma?`,
      header: 'Confirmar eliminación masiva',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        setEliminando(true);
        try {
          await api.deleteNovedadesMasivo(aplicado);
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

  const empleadoOptions = empleados.map(e => ({
    label: `${e.legajo ?? ''} — ${[e.apellido, e.nombre].filter(Boolean).join(', ')}`,
    value: e.id,
  }));
  const tipoOptions = tipos.map(t => ({ label: `${t.id} - ${t.descripcion ?? ''}`, value: t.id }));

  const nombreTemplate = row => `${row.apellido ?? ''}${row.apellido && row.nombre ? ', ' : ''}${row.nombre ?? ''}`;
  const fechaTemplate = row => (row.fecha ? new Date(row.fecha).toLocaleDateString('es-AR') : '—');

  return (
    <div className="page-novedades">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-trash" /> Eliminar Novedades
        </h2>
      </div>

      <div className="filtros-toolbar">
        <div className="form-field">
          <label>Fecha</label>
          <Calendar
            value={fecha}
            onChange={handleFechaChange}
            disabled={loading}
            dateFormat="dd/mm/yy"
            showIcon
            showButtonBar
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
          valores={filtro}
        >
          <div className="form-field">
            <label>Empleado</label>
            <Dropdown
              name="empleado"
              value={filtro.empleado}
              options={empleadoOptions}
              onChange={handleFiltroChange}
              filter
              showClear
              style={{ width: '100%' }}
            />
          </div>
          <div className="form-field">
            <label>Novedad</label>
            <Dropdown
              name="tipoNovedad"
              value={filtro.tipoNovedad}
              options={tipoOptions}
              onChange={handleFiltroChange}
              filter
              showClear
              style={{ width: '100%' }}
            />
          </div>
        </Filtros>
      </div>

      <div className="candidatos-actions">
        <span className="total-registros">Total: {registros.length} registros</span>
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
        emptyMessage="Usá 'Vista previa' para ver qué se va a eliminar"
      >
        <Column sortable field="legajo" header="Legajo" style={{ width: '90px' }} />
        <Column sortable sortField="apellido" body={nombreTemplate} header="Apellido y Nombre" />
        <Column sortable field="tipo_novedad" header="Novedad" style={{ width: '160px' }} />
        <Column sortable field="tipo_novedad_desc" header="Descripción" />
        <Column sortable sortField="fecha" body={fechaTemplate} header="Fecha" style={{ width: '110px' }} />
        <Column sortable field="value" header="Valor" style={{ width: '120px' }} />
      </DataTable>
    </div>
  );
}
