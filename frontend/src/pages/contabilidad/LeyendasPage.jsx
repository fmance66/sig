import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/leyendas';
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

const EMPTY_FORM = { leyenda: '', orden: '' };

const esquemaForm = z.looseObject({
  leyenda: requerido('La leyenda es requerida'),
});

const CAMPOS_BUSQUEDA = ['leyenda'];

export default function LeyendasPage() {
  const { empresa } = useEmpresa();
  const [leyendas, setLeyendas] = useState([]);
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
      const res = await api.getLeyendas(empresa.id);
      setLeyendas(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el listado de leyendas' });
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
    form.reset({ leyenda: row.leyenda ?? '', orden: row.orden ?? '' });
    setEditMode(true);
    setEditId(row.id);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      if (editMode) {
        await api.updateLeyenda(editId, empresa.id, valores);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Leyenda actualizada' });
      } else {
        await api.createLeyenda({ empresa: empresa.id, ...valores });
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Leyenda creada' });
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
      message: `¿Está seguro de eliminar la leyenda "${row.leyenda}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteLeyenda(row.id, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Leyenda eliminada' });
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
      <Button label="Agregar leyenda" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = leyendas.length > 10;
  const totalRegistros = (
    <span className="total-registros">Total: {contarFiltradas(leyendas, globalFilter, CAMPOS_BUSQUEDA)} registros</span>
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
            <i className="fa-solid fa-quote-right" /> Leyendas
          </h2>
        </div>

        <DataTable
          value={leyendas}
          loading={loading}
          paginator={hasPaginator}
          rows={10}
          rowsPerPageOptions={[10, 15, 25, 50]}
          paginatorRight={totalRegistros}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          emptyMessage="No hay leyendas registradas"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="leyenda" header="Leyenda" sortable />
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
          header={editMode ? 'Modificar leyenda' : 'Agregar leyenda'}
          footer={dialogFooter}
          style={{ width: '600px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <div className="form-grid">
            <CampoTexto name="leyenda" label="Leyenda" required full />
            <CampoTexto name="orden" label="Orden" type="number" />
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
