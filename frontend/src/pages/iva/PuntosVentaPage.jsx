import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/ivaPuntosVenta';
import { usePuntosVenta, useInvalidarPuntosVenta } from '../../api/ivaPuntosVenta';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import './iva.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoCheckbox, CampoTexto } from '../../components/form/Campos';
import { useRecordado } from '../../utils/useRecordado';
import { contarFiltradas } from '../../utils/contarFiltradas';

const EMPTY_FORM = {
  punto: '',
  nombre: '',
  rubro: '',
  rubro_auto: false,
  condicion: '',
  condicion_auto: false,
  activo: true,
};

const SI_NO = v => (v ? 'Sí' : 'No');

const SIN_REGISTROS = [];

const esquemaForm = z.looseObject({
  punto: requerido('El punto de venta es requerido'),
  nombre: requerido('El nombre es requerido'),
});

const CAMPOS_BUSQUEDA = ['punto', 'nombre'];

export default function PuntosVentaPage() {
  const { empresa } = useEmpresa();
  const { data: registros = SIN_REGISTROS, isLoading: loading } = usePuntosVenta(empresa?.id, {
    errorMessage: 'No se pudo cargar el listado de puntos de venta',
  });
  const invalidar = useInvalidarPuntosVenta();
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
    form.reset({
      punto: row.punto,
      nombre: row.nombre ?? '',
      rubro: row.rubro ?? '',
      rubro_auto: row.rubro_auto ?? false,
      condicion: row.condicion ?? '',
      condicion_auto: row.condicion_auto ?? false,
      activo: row.activo ?? true,
    });
    setEditMode(true);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const payload = {
        nombre: valores.nombre,
        rubro: valores.rubro,
        rubro_auto: valores.rubro_auto,
        condicion: valores.condicion,
        condicion_auto: valores.condicion_auto,
        activo: valores.activo,
      };
      if (editMode) {
        await api.updatePuntoVenta(valores.punto, empresa.id, payload);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Punto de venta actualizado' });
      } else {
        await api.createPuntoVenta({ punto: valores.punto, empresa: empresa.id, ...payload });
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Punto de venta creado' });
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
      message: `¿Está seguro de eliminar el punto de venta "${row.punto} - ${row.nombre ?? ''}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deletePuntoVenta(row.punto, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Punto de venta eliminado' });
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
      <Button label="Agregar punto de venta" icon="fa-solid fa-plus" size="small" onClick={openNew} />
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
            <i className="fa-solid fa-store" /> Punto de Venta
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
          emptyMessage="No hay puntos de venta registrados"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="punto" header="Punto" sortable style={{ width: '90px' }} />
          <Column field="nombre" header="Nombre" sortable />
          <Column field="rubro" header="Rubro" sortable style={{ width: '140px' }} />
          <Column field="condicion" header="Condición" sortable style={{ width: '140px' }} />
          <Column field="activo" body={r => SI_NO(r.activo)} header="Activo" sortable style={{ width: '90px' }} />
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
          header={editMode ? 'Modificar punto de venta' : 'Agregar punto de venta'}
          footer={dialogFooter}
          style={{ width: '600px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <div className="form-grid">
            {!editMode && <CampoTexto name="punto" label="Punto" required type="number" />}
            <CampoTexto name="nombre" label="Nombre" required full />
            <div className="form-row-12">
              <CampoTexto name="rubro" label="Rubro" span={10} />
              <CampoCheckbox name="rubro_auto" label="Auto" span={2} />
            </div>
            <div className="form-row-12">
              <CampoTexto name="condicion" label="Condición" span={6} />
              <CampoCheckbox name="condicion_auto" label="Auto" span={2} />
              <CampoCheckbox name="activo" label="Activo" span={4} />
            </div>
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
