import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { toIsoDate } from '../../utils/dates';
import * as api from '../../api/historialEmpleado';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores } from '../../utils/esquemas';
import { CampoFecha, CampoTexto } from '../../components/form/Campos';

const EMPTY = { campo: '', fecha_desde: null, fecha_hasta: null, valor: '' };

const esquemaForm = z.looseObject({});

export default function HistorialTab({ empleadoId, toast }) {
  const [historial, setHistorial] = useState([]);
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
      const res = await api.getHistorial(empleadoId);
      setHistorial(res.data.resultado);
    } catch {
      toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el historial' });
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
    if (!valores.campo.trim() || !valores.fecha_desde) {
      toast.current?.show({ severity: 'warn', summary: 'Atención', detail: 'Campo y fecha desde son requeridos' });
      return;
    }
    setSaving(true);
    try {
      await api.createHistorialEmpleado({
        empleado: empleadoId,
        campo: valores.campo,
        fecha_desde: toIsoDate(valores.fecha_desde),
        fecha_hasta: toIsoDate(valores.fecha_hasta),
        valor: valores.valor,
      });
      toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Registro agregado' });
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
      message: `¿Está seguro de eliminar el registro de "${row.campo}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteHistorial(empleadoId, row.campo, toIsoDate(row.fecha_desde));
          toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Registro eliminado' });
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
        <span>Guardá primero el legajo para ver el historial.</span>
      </div>
    );
  }

  const fechaTemplate = field => row => (row[field] ? new Date(row[field]).toLocaleDateString('es-AR') : '—');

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
              <CampoTexto name="campo" label="Campo" required full />
              <CampoFecha
                name="fecha_desde"
                label="Fecha Desde"
                required
                dateFormat="dd/mm/yy"
                showIcon
                showButtonBar={false}
              />
              <CampoFecha name="fecha_hasta" label="Fecha Hasta" dateFormat="dd/mm/yy" showIcon showButtonBar={false} />
              <CampoTexto name="valor" label="Valor" full />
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
          {!showForm && <Button label="Nuevo registro" icon="fa-solid fa-plus" size="small" onClick={openNew} />}
        </div>

        <DataTable
          removableSort
          value={historial}
          loading={loading}
          emptyMessage="No hay historial registrado"
          size="small"
          stripedRows
        >
          <Column sortable field="campo" header="Campo" style={{ width: '130px' }} />
          <Column sortable field="campo_desc" header="Descripción" />
          <Column
            sortable
            sortField="fecha_desde"
            body={fechaTemplate('fecha_desde')}
            header="Fecha Desde"
            style={{ width: '110px' }}
          />
          <Column
            sortable
            sortField="fecha_hasta"
            body={fechaTemplate('fecha_hasta')}
            header="Fecha Hasta"
            style={{ width: '110px' }}
          />
          <Column sortable field="valor" header="Valor" />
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
