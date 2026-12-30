import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/centrosCosto';
import { useCentrosCosto, useInvalidarCentrosCosto } from '../../api/centrosCosto';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import './contabilidad.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoTexto } from '../../components/form/Campos';
import { useRecordado } from '../../utils/useRecordado';
import { contarFiltradas } from '../../utils/contarFiltradas';
import { ordenarNumeros } from '../../utils/ordenarNumeros';

const EMPTY_FORM = { id: '', descripcion: '', orden: '' };

const SIN_REGISTROS = [];

const esquemaForm = z.looseObject({
  id: requerido('El código es requerido'),
  descripcion: requerido('La descripción es requerida'),
});

const CAMPOS_BUSQUEDA = ['id', 'descripcion'];

export default function CentrosDeCostoPage() {
  const { empresa } = useEmpresa();
  const { data: centros = SIN_REGISTROS, isLoading: loading } = useCentrosCosto(empresa?.id, {
    errorMessage: 'No se pudo cargar el listado de centros de costo',
  });
  const invalidar = useInvalidarCentrosCosto();
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const toast = useNotificar();

  function openNew() {
    form.reset(EMPTY_FORM);
    setEditMode(false);
    setDialogVisible(true);
  }

  function openEdit(row) {
    form.reset({ id: row.id, descripcion: row.descripcion ?? '', orden: row.orden ?? '' });
    setEditMode(true);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const payload = { descripcion: valores.descripcion, orden: valores.orden };
      if (editMode) {
        await api.updateCentroCosto(valores.id, empresa.id, payload);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Centro de costo actualizado' });
      } else {
        await api.createCentroCosto({ id: valores.id, empresa: empresa.id, ...payload });
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Centro de costo creado' });
      }
      setDialogVisible(false);
      invalidar(empresa.id);
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, avisarErrores(toast));

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar el centro de costo "${row.descripcion || row.id}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteCentroCosto(row.id, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Centro de costo eliminado' });
          invalidar(empresa.id);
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
      <Button label="Agregar centro de costo" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = centros.length > 10;
  const totalRegistros = (
    <span className="total-registros">Total: {contarFiltradas(centros, globalFilter, CAMPOS_BUSQUEDA)} registros</span>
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
      <div className="page-contabilidad">
        <div className="page-header-row">
          <BotonVolver />
          <h2 className="page-title">
            <i className="fa-solid fa-sitemap" /> Centros de Costo
          </h2>
        </div>

        <DataTable
          value={centros}
          loading={loading}
          paginator={hasPaginator}
          rows={10}
          rowsPerPageOptions={[10, 15, 25, 50]}
          paginatorRight={totalRegistros}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          emptyMessage="No hay centros de costo registrados"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="id" header="Centro de Costo" sortable style={{ width: '180px' }} />
          <Column field="descripcion" header="Descripción" sortable />
          <Column sortFunction={ordenarNumeros} field="orden" header="Orden" sortable style={{ width: '100px' }} />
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
          header={editMode ? 'Modificar centro de costo' : 'Agregar centro de costo'}
          footer={dialogFooter}
          style={{ width: '600px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <div className="form-grid">
            {!editMode && <CampoTexto name="id" label="Código" required />}
            <CampoTexto name="descripcion" label="Descripción" required />
            <CampoTexto name="orden" label="Orden" type="number" />
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
