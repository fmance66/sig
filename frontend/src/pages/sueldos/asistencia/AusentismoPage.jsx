import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import { useEmpresa } from '../../../context/EmpresaContext';
import BuscadorTabla from '../../../components/BuscadorTabla';
import { useCatalogo } from '../../../api/catalogo';
import { useEmpleados } from '../../../api/empleados';
import * as api from '../../../api/ausentismo';
import { toDate, toIsoDate } from '../../../utils/dates';
import BotonVolver from '../../../components/BotonVolver';
import { useNotificar } from '../../../context/NotificacionesContext';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../../utils/esquemas';
import { CampoFecha, CampoSelect, CampoTextarea } from '../../../components/form/Campos';
import { useRecordado } from '../../../utils/useRecordado';
import { contarFiltradas } from '../../../utils/contarFiltradas';

const EMPTY_FORM = { empleado: null, motivo: null, fecha_desde: null, fecha_hasta: null, observaciones: '' };

const SIN_EMPLEADOS = [];

const SIN_CATALOGO = [];

const esquemaForm = z.looseObject({
  empleado: requerido('El empleado es requerido'),
  motivo: requerido('El motivo es requerido'),
  fecha_desde: requerido('La fecha desde es requerida'),
});

const CAMPOS_BUSQUEDA = ['legajo', 'apellido', 'nombre', 'motivo', 'motivo_desc'];

export default function AusentismoPage() {
  const { empresa } = useEmpresa();
  const [ausentismos, setAusentismos] = useState([]);
  const { data: empleados = SIN_EMPLEADOS } = useEmpleados(empresa?.id, 'activo');
  const { data: motivos = SIN_CATALOGO } = useCatalogo('/motivos-ausentismo', { errorMessage: null });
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
      const res = await api.getAusentismosList({ empresa: empresa?.id });
      setAusentismos(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los ausentismos' });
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
      motivo: row.motivo,
      fecha_desde: toDate(row.fecha_desde),
      fecha_hasta: toDate(row.fecha_hasta),
      observaciones: row.observaciones ?? '',
    });
    setEditMode(true);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const fecha_desde = toIsoDate(valores.fecha_desde);
      const fecha_hasta = toIsoDate(valores.fecha_hasta);
      if (editMode) {
        await api.updateAusentismo(valores.empleado, valores.motivo, fecha_desde, {
          fecha_hasta,
          observaciones: valores.observaciones,
        });
      } else {
        await api.createAusentismo({
          empleado: valores.empleado,
          motivo: valores.motivo,
          fecha_desde,
          fecha_hasta,
          observaciones: valores.observaciones,
        });
      }
      toast.current.show({
        severity: 'success',
        summary: 'OK',
        detail: editMode ? 'Ausentismo actualizado' : 'Ausentismo creado',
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
      message: `¿Está seguro de eliminar el ausentismo de "${row.apellido}, ${row.nombre}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteAusentismo(row.empleado, row.motivo, toIsoDate(row.fecha_desde));
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Registro eliminado' });
          load();
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar el registro' });
        }
      },
    });
  }

  const empleadoOptions = empleados.map(e => ({ label: `${e.legajo} - ${e.apellido}, ${e.nombre}`, value: e.id }));
  const motivoOptions = motivos.map(m => ({ label: `${m.id} - ${m.descripcion ?? ''}`, value: m.id }));

  const nombreTemplate = row => `${row.apellido ?? ''}${row.apellido && row.nombre ? ', ' : ''}${row.nombre ?? ''}`;
  const fechaTemplate = field => row => (row[field] ? new Date(row[field]).toLocaleDateString('es-AR') : '—');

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
      <Button label="Agregar ausentismo" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = ausentismos.length > 10;
  const totalRegistros = (
    <span className="total-registros">
      Total: {contarFiltradas(ausentismos, globalFilter, CAMPOS_BUSQUEDA)} registros
    </span>
  );
  const tableFooter =
    !hasPaginator && ausentismos.length > 0 ? <div className="table-footer-right">{totalRegistros}</div> : null;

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
            <i className="fa-solid fa-user-slash" /> Ausentismo
          </h2>
        </div>

        <DataTable
          value={ausentismos}
          loading={loading}
          paginator={hasPaginator}
          rows={10}
          rowsPerPageOptions={[10, 25, 50, 100]}
          paginatorRight={totalRegistros}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          footer={tableFooter}
          emptyMessage="No hay ausentismos registrados"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="legajo" header="Legajo" sortable style={{ width: '90px' }} />
          <Column body={nombreTemplate} header="Apellido y Nombre" sortField="apellido" sortable />
          <Column field="motivo" header="Motivo" sortable style={{ width: '140px' }} />
          <Column sortable field="motivo_desc" header="Descripción" />
          <Column
            body={fechaTemplate('fecha_desde')}
            header="Fecha Desde"
            sortField="fecha_desde"
            sortable
            style={{ width: '110px' }}
          />
          <Column
            sortable
            sortField="fecha_hasta"
            body={fechaTemplate('fecha_hasta')}
            header="Fecha Hasta"
            style={{ width: '110px' }}
          />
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
          header={editMode ? 'Modificar ausentismo' : 'Agregar ausentismo'}
          footer={dialogFooter}
          style={{ width: '480px' }}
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
            <CampoSelect
              name="motivo"
              label="Motivo de Ausentismo"
              required
              full
              options={motivoOptions}
              placeholder="Seleccionar"
              filter
              showClear
              disabled={editMode}
            />
            <CampoFecha
              name="fecha_desde"
              label="Fecha Desde"
              required
              dateFormat="dd/mm/yy"
              showIcon
              disabled={editMode}
              showButtonBar={false}
            />
            <CampoFecha name="fecha_hasta" label="Fecha Hasta" dateFormat="dd/mm/yy" showIcon showButtonBar={false} />
            <CampoTextarea name="observaciones" label="Observaciones" full rows={3} autoResize />
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
