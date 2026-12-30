import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { toIsoDate } from '../../utils/dates';
import * as api from '../../api/novedades';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores } from '../../utils/esquemas';
import { CampoFecha, CampoTexto } from '../../components/form/Campos';

const EMPTY = { tipo_novedad: '', fecha: null, value: '' };

const esquemaForm = z.looseObject({});

export default function NovedadesTab({ empleadoId, toast }) {
  const [novedades, setNovedades] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (empleadoId) load();
  }, [empleadoId]);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getNovedades(empleadoId);
      setNovedades(res.data.resultado);
    } catch {
      toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar las novedades' });
    } finally {
      setLoading(false);
    }
  }

  function openNew() {
    form.reset(EMPTY);
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    form.reset(EMPTY);
  }

  const handleSave = form.handleSubmit(async valores => {
    if (!valores.tipo_novedad.trim() || !valores.fecha) {
      toast.current?.show({ severity: 'warn', summary: 'Atención', detail: 'Tipo de novedad y fecha son requeridos' });
      return;
    }
    setSaving(true);
    try {
      await api.createNovedad({
        empleado: empleadoId,
        tipo_novedad: valores.tipo_novedad,
        fecha: toIsoDate(valores.fecha),
        value: valores.value,
      });
      toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Novedad agregada' });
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
      message: `¿Está seguro de eliminar la novedad "${row.tipo_novedad}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteNovedad(empleadoId, row.tipo_novedad, toIsoDate(row.fecha));
          toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Novedad eliminada' });
          load();
        } catch {
          toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

  if (!empleadoId) {
    return (
      <div className="tab-empty-msg">
        <i className="fa-solid fa-circle-info" />
        <span>Guardá primero el legajo para administrar novedades.</span>
      </div>
    );
  }

  const fechaTemplate = row => (row.fecha ? new Date(row.fecha).toLocaleDateString('es-AR') : '—');

  const accionesTemplate = row => (
    <div className="acciones-col">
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
      <div className="sub-tab">
        {showForm && (
          <div className="sub-form">
            <div className="form-grid">
              <CampoTexto name="tipo_novedad" label="Tipo de Novedad" required full />
              <CampoFecha name="fecha" label="Fecha" required dateFormat="dd/mm/yy" showIcon showButtonBar={false} />
              <CampoTexto name="value" label="Valor" />
            </div>
            <div className="sub-form-actions">
              <Button
                label="Cancelar"
                icon="fa-solid fa-xmark"
                className="p-button-text"
                onClick={cancelForm}
                disabled={saving}
              />
              <Button label="Agregar" icon="fa-solid fa-check" onClick={handleSave} loading={saving} />
            </div>
          </div>
        )}

        <div className="sub-tab-header">
          {!showForm && <Button label="Nueva novedad" icon="fa-solid fa-plus" size="small" onClick={openNew} />}
        </div>

        <DataTable
          removableSort
          value={novedades}
          loading={loading}
          emptyMessage="No hay novedades registradas"
          size="small"
          stripedRows
        >
          <Column sortable field="tipo_novedad" header="Novedad" style={{ width: '140px' }} />
          <Column sortable field="tipo_novedad_desc" header="Descripción" />
          <Column sortable sortField="fecha" body={fechaTemplate} header="Fecha" style={{ width: '110px' }} />
          <Column sortable field="value" header="Valor" />
          <Column
            body={accionesTemplate}
            header="Acciones"
            alignHeader="center"
            style={{ width: '70px', textAlign: 'center' }}
          />
        </DataTable>
      </div>
    </FormProvider>
  );
}
