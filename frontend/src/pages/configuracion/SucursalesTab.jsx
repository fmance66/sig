import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import * as api from '../../api/sucursales';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores } from '../../utils/esquemas';
import { CampoCheckbox, CampoTexto } from '../../components/form/Campos';

const EMPTY = {
  sucursal: '',
  nombre_fantasia: '',
  direccion: '',
  localidad: '',
  provincia: '',
  cpa: '',
  codigo_zona: '',
  telefono: '',
  email: '',
  login: false,
  orden: '',
};

const esquemaForm = z.looseObject({});

export default function SucursalesTab({ empresaId, toast }) {
  const [sucursales, setSucursales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (empresaId) load();
  }, [empresaId]);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getSucursales(empresaId);
      setSucursales(res.data.resultado);
    } catch {
      toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar las sucursales' });
    } finally {
      setLoading(false);
    }
  }

  function openNew() {
    form.reset(EMPTY);
    setEditingId(null);
    setShowForm(true);
  }

  function openEdit(row) {
    form.reset({
      sucursal: row.sucursal ?? '',
      nombre_fantasia: row.nombre_fantasia ?? '',
      direccion: row.direccion ?? '',
      localidad: row.localidad ?? '',
      provincia: row.provincia ?? '',
      cpa: row.cpa ?? '',
      codigo_zona: row.codigo_zona ?? '',
      telefono: row.telefono ?? '',
      email: row.email ?? '',
      login: row.login ?? false,
      orden: row.orden ?? '',
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    form.reset(EMPTY);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      if (editingId) {
        await api.updateSucursal(editingId, valores);
        toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Sucursal actualizada' });
      } else {
        await api.createSucursal({ ...valores, empresa: empresaId });
        toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Sucursal agregada' });
      }
      cancelForm();
      load();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current?.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, avisarErrores(toast));

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar la sucursal "${row.sucursal || row.nombre_fantasia}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteSucursal(row.id);
          toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Sucursal eliminada' });
          load();
        } catch {
          toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

  if (!empresaId) {
    return (
      <div className="tab-empty-msg">
        <i className="fa-solid fa-circle-info" />
        <span>Guardá primero la empresa para administrar sucursales.</span>
      </div>
    );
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

  return (
    <FormProvider {...form}>
      <div className="sucursales-tab">
        {showForm && (
          <div className="sucursal-form">
            <div className="form-grid">
              <CampoTexto name="sucursal" label="Sucursal" />
              <CampoTexto name="nombre_fantasia" label="Nombre de Fantasía" />
              <CampoTexto name="direccion" label="Dirección" full />
              <CampoTexto name="localidad" label="Localidad" />
              <CampoTexto name="provincia" label="Provincia" />
              <CampoTexto name="cpa" label="Código Postal" />
              <CampoTexto name="codigo_zona" label="Código de Zona" />
              <CampoTexto name="telefono" label="Teléfono" />
              <CampoTexto name="email" label="Email" />
              <CampoTexto name="orden" label="Orden" type="number" />
              <CampoCheckbox name="login" label="Login" />
            </div>
            <div className="sucursal-form-actions">
              <Button
                label="Cancelar"
                icon="fa-solid fa-xmark"
                className="p-button-text"
                onClick={cancelForm}
                disabled={saving}
              />
              <Button
                label={editingId ? 'Guardar' : 'Agregar'}
                icon="fa-solid fa-check"
                onClick={handleSave}
                loading={saving}
              />
            </div>
          </div>
        )}

        <div className="sucursales-table-header">
          {!showForm && <Button label="Nueva sucursal" icon="fa-solid fa-plus" size="small" onClick={openNew} />}
        </div>

        <DataTable
          removableSort
          value={sucursales}
          loading={loading}
          emptyMessage="No hay sucursales registradas"
          size="small"
          stripedRows
        >
          <Column field="sucursal" header="Sucursal" sortable />
          <Column field="nombre_fantasia" header="Nombre de Fantasía" sortable />
          <Column field="localidad" header="Localidad" sortable style={{ width: '130px' }} />
          <Column field="provincia" header="Provincia" sortable style={{ width: '120px' }} />
          <Column field="telefono" header="Teléfono" sortable style={{ width: '110px' }} />
          <Column
            body={accionesTemplate}
            header="Acciones"
            alignHeader="center"
            style={{ width: '90px', textAlign: 'center' }}
          />
        </DataTable>
      </div>
    </FormProvider>
  );
}
