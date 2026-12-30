import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/ivaModalidades';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import './iva.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoTexto } from '../../components/form/Campos';
import { useRecordado } from '../../utils/useRecordado';
import { ordenarNumeros } from '../../utils/ordenarNumeros';
import { contarFiltradas } from '../../utils/contarFiltradas';

const EMPTY_FORM = { descripcion: '', orden: '' };

const esquemaForm = z.looseObject({
  descripcion: requerido('La descripción es requerida'),
});

const CAMPOS_BUSQUEDA = ['descripcion'];

export default function ModalidadesPage() {
  const { empresa } = useEmpresa();
  const [registros, setRegistros] = useState([]);
  const [loading, setLoading] = useState(false);
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    if (empresa) load();
  }, [empresa?.id]);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getModalidades(empresa.id);
      setRegistros(res.data.resultado);
    } catch {
      toast.current.show({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo cargar el listado de modalidades',
      });
    } finally {
      setLoading(false);
    }
  }

  function openNew() {
    form.reset(EMPTY_FORM);
    setEditMode(false);
    setEditId(null);
    setDialogVisible(true);
  }

  function openEdit(row) {
    form.reset({ descripcion: row.descripcion ?? '', orden: row.orden ?? '' });
    setEditMode(true);
    setEditId(row.id);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      if (editMode) {
        await api.updateModalidad(editId, empresa.id, valores);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Modalidad actualizada' });
      } else {
        await api.createModalidad({ empresa: empresa.id, ...valores });
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Modalidad creada' });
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
      message: `¿Está seguro de eliminar la modalidad "${row.descripcion}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteModalidad(row.id, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Modalidad eliminada' });
          load();
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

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
      <Button label="Agregar modalidad" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = registros.length > 10;
  const totalRegistros = (
    <span className="total-registros">
      Total: {contarFiltradas(registros, globalFilter, CAMPOS_BUSQUEDA)} registros
    </span>
  );

  const dialogFooter = (
    <div className="dialog-footer-btns mt-2">
      <Button
        label="Cancelar"
        icon="fa-solid fa-xmark"
        className="p-button-text"
        onClick={() => setDialogVisible(false)}
        disabled={saving}
      />
      <Button label="Guardar" icon="fa-solid fa-check" onClick={handleSave} loading={saving} />
    </div>
  );

  return (
    <FormProvider {...form}>
      <div className="page-iva">
        <div className="page-header-row">
          <BotonVolver />
          <h2 className="page-title">
            <i className="fa-solid fa-list-check" /> Modalidades
          </h2>
        </div>

        <DataTable
          value={registros}
          loading={loading}
          paginator={hasPaginator}
          rows={10}
          rowsPerPageOptions={[10, 15, 25, 50]}
          paginatorRight={totalRegistros}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          emptyMessage="No hay modalidades registradas"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="descripcion" header="Descripción" sortable />
          <Column field="orden" header="Orden" sortFunction={ordenarNumeros} sortable style={{ width: '100px' }} />
          <Column
            body={accionesTemplate}
            header="Acciones"
            alignHeader="center"
            style={{ width: '100px', textAlign: 'center' }}
          />
        </DataTable>

        <Dialog
          visible={dialogVisible}
          onHide={() => setDialogVisible(false)}
          header={editMode ? 'Modificar modalidad' : 'Agregar modalidad'}
          footer={dialogFooter}
          style={{ width: '600px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <div className="form-grid">
            <CampoTexto name="descripcion" label="Descripción" required full />
            <CampoTexto name="orden" label="Orden" type="number" />
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
