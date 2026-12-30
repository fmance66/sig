import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import { useEmpresa } from '../../../context/EmpresaContext';
import BuscadorTabla from '../../../components/BuscadorTabla';
import { useEmpleados } from '../../../api/empleados';
import * as api from '../../../api/presentismo';
import { toDate, toIsoDate, toTimeDate, toIsoTime } from '../../../utils/dates';
import BotonVolver from '../../../components/BotonVolver';
import { useNotificar } from '../../../context/NotificacionesContext';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../../utils/esquemas';
import { CampoFecha, CampoSelect } from '../../../components/form/Campos';
import { useRecordado } from '../../../utils/useRecordado';
import { contarFiltradas } from '../../../utils/contarFiltradas';

const TIPO_OPTIONS = [
  { label: 'Entrada', value: 'ENTRADA' },
  { label: 'Salida', value: 'SALIDA' },
];

const EMPTY_FORM = { empleado: null, fecha: null, hora: null, tipo: null };

const SIN_EMPLEADOS = [];

const esquemaForm = z.looseObject({
  empleado: requerido('El empleado es requerido'),
  fecha: requerido('La fecha es requerida'),
  hora: requerido('La hora es requerida'),
});

const CAMPOS_BUSQUEDA = ['legajo', 'apellido', 'nombre', 'tipo'];

export default function PresentismoPage() {
  const { empresa } = useEmpresa();
  const [presentismos, setPresentismos] = useState([]);
  const { data: empleados = SIN_EMPLEADOS } = useEmpleados(empresa?.id, 'activo');
  const [loading, setLoading] = useState(false);
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    if (empresa) load();
  }, [empresa?.id]);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getPresentismosList({ empresa: empresa?.id });
      setPresentismos(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los presentismos' });
    } finally {
      setLoading(false);
    }
  }

  function openNew() {
    form.reset(EMPTY_FORM);
    setEditMode(false);
    setDialogVisible(true);
  }

  function openEdit(row) {
    form.reset({
      empleado: row.empleado,
      fecha: toDate(row.fecha),
      hora: toTimeDate(row.hora),
      tipo: row.tipo,
    });
    setEditMode(true);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const fecha = toIsoDate(valores.fecha);
      const hora = toIsoTime(valores.hora);
      if (editMode) {
        await api.updatePresentismo(valores.empleado, fecha, hora, { tipo: valores.tipo });
      } else {
        await api.createPresentismo({ empleado: valores.empleado, fecha, hora, tipo: valores.tipo });
      }
      toast.current.show({
        severity: 'success',
        summary: 'OK',
        detail: editMode ? 'Presentismo actualizado' : 'Presentismo creado',
      });
      setDialogVisible(false);
      load();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, avisarErrores(toast));

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar el registro de presentismo de "${row.apellido}, ${row.nombre}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deletePresentismo(row.empleado, toIsoDate(row.fecha), row.hora);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Registro eliminado' });
          load();
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar el registro' });
        }
      },
    });
  }

  const empleadoOptions = empleados.map(e => ({ label: `${e.legajo} - ${e.apellido}, ${e.nombre}`, value: e.id }));

  const nombreTemplate = row => `${row.apellido ?? ''}${row.apellido && row.nombre ? ', ' : ''}${row.nombre ?? ''}`;
  const fechaTemplate = row => (row.fecha ? new Date(row.fecha).toLocaleDateString('es-AR') : '—');
  const horaTemplate = row => (row.hora ? row.hora.slice(0, 5) : '—');

  const accionesTemplate = row => (
    <div className="acciones-col">
      <Button
        icon="fa-solid fa-pen"
        className="p-button-text p-button-sm"
        tooltip="Modificar"
        tooltipOptions={{ position: 'top' }}
        onClick={() => openEdit(row)}
      />
      <Button
        icon="fa-solid fa-trash"
        className="p-button-text p-button-sm p-button-danger"
        tooltip="Eliminar"
        tooltipOptions={{ position: 'top' }}
        onClick={() => handleDelete(row)}
      />
    </div>
  );

  const tableHeader = (
    <div className="table-toolbar my-2">
      <BuscadorTabla value={globalFilter} onChange={setGlobalFilter} />
      <Button label="Agregar presentismo" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = presentismos.length > 10;
  const totalRegistros = (
    <span className="total-registros">
      Total: {contarFiltradas(presentismos, globalFilter, CAMPOS_BUSQUEDA)} registros
    </span>
  );
  const tableFooter =
    !hasPaginator && presentismos.length > 0 ? <div className="table-footer-right">{totalRegistros}</div> : null;

  const dialogFooter = (
    <div className="dialog-footer-btns mt-2">
      <Button
        label="Cancelar"
        icon="fa-solid fa-xmark"
        className="p-button-text"
        onClick={() => setDialogVisible(false)}
        disabled={saving}
      />
      <Button label="Aceptar" icon="fa-solid fa-check" onClick={handleSave} loading={saving} />
    </div>
  );

  return (
    <FormProvider {...form}>
      <div className="page-novedades">
        <div className="page-header-row">
          <BotonVolver />
          <h2 className="page-title">
            <i className="fa-solid fa-clock" /> Presentismo
          </h2>
        </div>

        <DataTable
          value={presentismos}
          loading={loading}
          paginator={hasPaginator}
          rows={10}
          rowsPerPageOptions={[10, 25, 50, 100]}
          paginatorRight={totalRegistros}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          footer={tableFooter}
          emptyMessage="No hay presentismos registrados"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="legajo" header="Legajo" sortable style={{ width: '90px' }} />
          <Column body={nombreTemplate} header="Apellido y Nombre" sortField="apellido" sortable />
          <Column body={fechaTemplate} header="Fecha" sortField="fecha" sortable style={{ width: '110px' }} />
          <Column body={horaTemplate} header="Hora" sortField="hora" sortable style={{ width: '90px' }} />
          <Column field="tipo" header="Tipo" sortable style={{ width: '110px' }} />
          <Column
            body={accionesTemplate}
            header="Acciones"
            alignHeader="center"
            style={{ width: '90px', textAlign: 'center' }}
          />
        </DataTable>

        <Dialog
          visible={dialogVisible}
          onHide={() => setDialogVisible(false)}
          header={editMode ? 'Modificar presentismo' : 'Agregar presentismo'}
          footer={dialogFooter}
          style={{ width: '420px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <div className="form-grid">
            <CampoSelect
              name="empleado"
              label="Empleado"
              required
              full
              options={empleadoOptions}
              placeholder="Seleccionar"
              filter
              showClear
              disabled={editMode}
            />
            <CampoFecha
              name="fecha"
              label="Fecha"
              required
              dateFormat="dd/mm/yy"
              showIcon
              disabled={editMode}
              showButtonBar={false}
            />
            <CampoFecha
              name="hora"
              label="Hora"
              required
              timeOnly
              hourFormat="24"
              showIcon
              icon="fa-solid fa-clock"
              disabled={editMode}
              showButtonBar={false}
            />
            <CampoSelect name="tipo" label="Tipo" full options={TIPO_OPTIONS} placeholder="Seleccionar" showClear />
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
