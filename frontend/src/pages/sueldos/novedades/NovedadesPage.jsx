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
import * as api from '../../../api/novedades';
import { toDate, toIsoDate } from '../../../utils/dates';
import BotonVolver from '../../../components/BotonVolver';
import { useNotificar } from '../../../context/NotificacionesContext';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../../utils/esquemas';
import { CampoFecha, CampoSelect, CampoTexto } from '../../../components/form/Campos';
import { useRecordado } from '../../../utils/useRecordado';
import { contarFiltradas } from '../../../utils/contarFiltradas';

const EMPTY_FORM = { empleado: null, tipo_novedad: null, fecha: null, value: '' };

const SIN_EMPLEADOS = [];

const SIN_CATALOGO = [];

const esquemaForm = z.looseObject({
  empleado: requerido('El empleado es requerido'),
  tipo_novedad: requerido('La novedad es requerida'),
  fecha: requerido('La fecha es requerida'),
});

const CAMPOS_BUSQUEDA = ['legajo', 'apellido', 'nombre', 'tipo_novedad', 'tipo_novedad_desc'];

export default function NovedadesPage() {
  const { empresa } = useEmpresa();
  const [novedades, setNovedades] = useState([]);
  const { data: empleados = SIN_EMPLEADOS } = useEmpleados(empresa?.id, 'activo');
  const { data: tipos = SIN_CATALOGO } = useCatalogo('/tipos-novedad', { errorMessage: null });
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
      const res = await api.getNovedadesList({ empresa: empresa?.id });
      setNovedades(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar las novedades' });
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
      tipo_novedad: row.tipo_novedad,
      fecha: toDate(row.fecha),
      value: row.value ?? '',
    });
    setEditMode(true);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const fecha = toIsoDate(valores.fecha);
      if (editMode) {
        await api.updateNovedad(valores.empleado, valores.tipo_novedad, fecha, valores.value);
      } else {
        await api.createNovedad({
          empleado: valores.empleado,
          tipo_novedad: valores.tipo_novedad,
          fecha,
          value: valores.value,
        });
      }
      toast.current.show({
        severity: 'success',
        summary: 'OK',
        detail: editMode ? 'Novedad actualizada' : 'Novedad creada',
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
      message: `¿Está seguro de eliminar la novedad "${row.tipo_novedad}" de "${row.apellido}, ${row.nombre}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteNovedad(row.empleado, row.tipo_novedad, toIsoDate(row.fecha));
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Novedad eliminada' });
          load();
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar la novedad' });
        }
      },
    });
  }

  const empleadoOptions = empleados.map(e => ({ label: `${e.legajo} - ${e.apellido}, ${e.nombre}`, value: e.id }));
  const tipoOptions = tipos.map(t => ({ label: `${t.id} - ${t.descripcion ?? ''}`, value: t.id }));

  const nombreTemplate = row => `${row.apellido ?? ''}${row.apellido && row.nombre ? ', ' : ''}${row.nombre ?? ''}`;
  const fechaTemplate = row => (row.fecha ? new Date(row.fecha).toLocaleDateString('es-AR') : '—');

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
      <Button label="Agregar novedad" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = novedades.length > 10;
  const totalRegistros = (
    <span className="total-registros">
      Total: {contarFiltradas(novedades, globalFilter, CAMPOS_BUSQUEDA)} registros
    </span>
  );
  const tableFooter =
    !hasPaginator && novedades.length > 0 ? <div className="table-footer-right">{totalRegistros}</div> : null;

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
            <i className="fa-solid fa-bell" /> Novedades
          </h2>
        </div>

        <DataTable
          value={novedades}
          loading={loading}
          paginator={hasPaginator}
          rows={10}
          rowsPerPageOptions={[10, 25, 50, 100]}
          paginatorRight={totalRegistros}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          footer={tableFooter}
          emptyMessage="No hay novedades registradas"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="legajo" header="Legajo" sortable style={{ width: '90px' }} />
          <Column body={nombreTemplate} header="Apellido y Nombre" sortField="apellido" sortable />
          <Column field="tipo_novedad" header="Novedad" sortable style={{ width: '160px' }} />
          <Column sortable field="tipo_novedad_desc" header="Descripción" />
          <Column body={fechaTemplate} header="Fecha" sortField="fecha" sortable style={{ width: '110px' }} />
          <Column sortable field="value" header="Valor" style={{ width: '120px' }} />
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
          header={editMode ? 'Modificar novedad' : 'Agregar novedad'}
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
              name="tipo_novedad"
              label="Novedad"
              required
              full
              options={tipoOptions}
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
            <CampoTexto name="value" label="Valor" />
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
