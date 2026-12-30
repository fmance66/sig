import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../../components/BuscadorTabla';
import { createCatalogoApi } from '../../../api/catalogo';
import { toDate, toIsoDate } from '../../../utils/dates';
import BotonVolver from '../../../components/BotonVolver';
import { useNotificar } from '../../../context/NotificacionesContext';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../../utils/esquemas';
import { CampoFecha, CampoTexto } from '../../../components/form/Campos';
import { useRecordado } from '../../../utils/useRecordado';
import { contarFiltradas } from '../../../utils/contarFiltradas';

const api = createCatalogoApi('/feriados');

const EMPTY_FORM = { fecha: null, descripcion: '' };

const esquemaForm = z.looseObject({
  fecha: requerido('La fecha es requerida'),
});

const CAMPOS_BUSQUEDA = ['descripcion'];

export default function FeriadosPage() {
  const [feriados, setFeriados] = useState([]);
  const [loading, setLoading] = useState(false);
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getAll();
      setFeriados(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los feriados' });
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
    form.reset({ fecha: toDate(row.id), descripcion: row.descripcion ?? '' });
    setEditMode(true);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const fecha = toIsoDate(valores.fecha);
      if (editMode) {
        await api.update(fecha, { descripcion: valores.descripcion });
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Feriado actualizado' });
      } else {
        await api.create({ id: fecha, descripcion: valores.descripcion });
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Feriado creado' });
      }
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
      message: `¿Está seguro de eliminar el feriado "${row.descripcion || row.id}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.remove(toIsoDate(toDate(row.id)));
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Feriado eliminado' });
          load();
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar el feriado' });
        }
      },
    });
  }

  const fechaTemplate = row => (row.id ? new Date(row.id).toLocaleDateString('es-AR') : '—');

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
      <Button label="Agregar feriado" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = feriados.length > 10;
  const totalRegistros = (
    <span className="total-registros">Total: {contarFiltradas(feriados, globalFilter, CAMPOS_BUSQUEDA)} registros</span>
  );
  const tableFooter =
    !hasPaginator && feriados.length > 0 ? <div className="table-footer-right">{totalRegistros}</div> : null;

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
            <i className="fa-solid fa-umbrella-beach" /> Feriados
          </h2>
        </div>

        <DataTable
          value={feriados}
          loading={loading}
          paginator={hasPaginator}
          rows={10}
          rowsPerPageOptions={[10, 25, 50, 100]}
          paginatorRight={totalRegistros}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          footer={tableFooter}
          emptyMessage="No hay feriados registrados"
          size="small"
          stripedRows
          removableSort
        >
          <Column body={fechaTemplate} header="Feriado" sortField="id" sortable style={{ width: '140px' }} />
          <Column field="descripcion" header="Descripción" sortable />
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
          header={editMode ? 'Modificar feriado' : 'Agregar feriado'}
          footer={dialogFooter}
          style={{ width: '420px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <div className="form-grid">
            <CampoFecha
              name="fecha"
              label="Fecha"
              required
              dateFormat="dd/mm/yy"
              showIcon
              disabled={editMode}
              showButtonBar={false}
            />
            <CampoTexto name="descripcion" label="Descripción" full />
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
