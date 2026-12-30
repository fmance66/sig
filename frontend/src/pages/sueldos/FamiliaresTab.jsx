import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { toDate, toIsoDate } from '../../utils/dates';
import * as api from '../../api/familiares';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores } from '../../utils/esquemas';
import { CampoFecha, CampoSelect, CampoTexto } from '../../components/form/Campos';

const PARENTESCO_OPTIONS = ['CONYUGE', 'HIJO', 'PRENATAL', 'FAMILIAR', 'OTRO'].map(v => ({
  label: v.charAt(0) + v.slice(1).toLowerCase(),
  value: v,
}));

const ESTUDIO_OPTIONS = ['PREESCOLAR', 'PRIMARIA', 'SECUNDARIA', 'TERCIARIA', 'UNIVERSIDAD'].map(v => ({
  label: v.charAt(0) + v.slice(1).toLowerCase(),
  value: v,
}));

const ESTADO_ACADEMICO_OPTIONS = [
  { label: 'En curso', value: 'EN_CURSO' },
  { label: 'Completo', value: 'COMPLETO' },
  { label: 'Incompleto', value: 'INCOMPLETO' },
];

const SI_NO_OPTIONS = [
  { label: 'Sí', value: 'SI' },
  { label: 'No', value: 'NO' },
];

const EMPTY = {
  parentesco: '',
  apellido: '',
  nombre: '',
  fecha_alta: null,
  cuil: '',
  sexo: '',
  fecha_nacimiento: null,
  nacionalidad: '',
  tipo_documento: '',
  numero_documento: '',
  estudio: '',
  estado_academico: '',
  anio_academico: '',
  discapacidad: 'NO',
  adopcion: 'NO',
  adherente: 'NO',
  deducible: 'SI',
  porcentaje: '',
};

function edad(fechaNacimiento) {
  if (!fechaNacimiento) return '—';
  const nac = new Date(fechaNacimiento);
  const hoy = new Date();
  let e = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) e--;
  return e;
}

const esquemaForm = z.looseObject({});

export default function FamiliaresTab({ empleadoId, toast }) {
  const [familiares, setFamiliares] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (empleadoId) load();
  }, [empleadoId]);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getFamiliares(empleadoId);
      setFamiliares(res.data.resultado);
    } catch {
      toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los familiares' });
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
      parentesco: row.parentesco ?? '',
      apellido: row.apellido ?? '',
      nombre: row.nombre ?? '',
      fecha_alta: toDate(row.fecha_alta),
      cuil: row.cuil ?? '',
      sexo: row.sexo ?? '',
      fecha_nacimiento: toDate(row.fecha_nacimiento),
      nacionalidad: row.nacionalidad ?? '',
      tipo_documento: row.tipo_documento ?? '',
      numero_documento: row.numero_documento ?? '',
      estudio: row.estudio ?? '',
      estado_academico: row.estado_academico ?? '',
      anio_academico: row.anio_academico ?? '',
      discapacidad: row.discapacidad ?? 'NO',
      adopcion: row.adopcion ?? 'NO',
      adherente: row.adherente ?? 'NO',
      deducible: row.deducible ?? 'SI',
      porcentaje: row.porcentaje ?? '',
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
    if (!valores.apellido.trim()) {
      toast.current?.show({ severity: 'warn', summary: 'Atención', detail: 'El apellido es requerido' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...valores,
        fecha_alta: toIsoDate(valores.fecha_alta),
        fecha_nacimiento: toIsoDate(valores.fecha_nacimiento),
      };
      if (editingId) {
        await api.updateFamiliar(empleadoId, editingId, payload);
        toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Familiar actualizado' });
      } else {
        await api.createFamiliar({ ...payload, empleado: empleadoId });
        toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Familiar agregado' });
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
      message: `¿Está seguro de eliminar a "${row.apellido}, ${row.nombre}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteFamiliar(empleadoId, row.id);
          toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Familiar eliminado' });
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
        <span>Guardá primero el legajo para administrar familiares.</span>
      </div>
    );
  }

  const edadTemplate = row => edad(row.fecha_nacimiento);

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
      <div className="sub-tab">
        {showForm && (
          <div className="sub-form">
            <div className="form-grid">
              <CampoSelect
                name="parentesco"
                label="Parentesco"
                options={PARENTESCO_OPTIONS}
                placeholder="Seleccionar"
                showClear
              />
              <CampoTexto name="apellido" label="Apellido" required />
              <CampoTexto name="nombre" label="Nombre" />
              <CampoFecha
                name="fecha_alta"
                label="Fecha de Alta"
                dateFormat="dd/mm/yy"
                showIcon
                showButtonBar={false}
              />
              <CampoFecha
                name="fecha_nacimiento"
                label="Fecha de Nacimiento"
                dateFormat="dd/mm/yy"
                showIcon
                showButtonBar={false}
              />
              <CampoTexto name="cuil" label="C.U.I.L." />
              <CampoTexto name="nacionalidad" label="Nacionalidad" />
              <CampoTexto name="tipo_documento" label="Tipo Documento" placeholder="DNI" />
              <CampoTexto name="numero_documento" label="Número Documento" />
              <CampoSelect
                name="estudio"
                label="Estudio"
                options={ESTUDIO_OPTIONS}
                placeholder="Seleccionar"
                showClear
              />
              <CampoSelect
                name="estado_academico"
                label="Estado Académico"
                options={ESTADO_ACADEMICO_OPTIONS}
                placeholder="Seleccionar"
                showClear
              />
              <CampoTexto name="anio_academico" label="Año Académico" type="number" />
              <CampoSelect
                name="adherente"
                label="Adherente Obra Social"
                options={SI_NO_OPTIONS}
                showClear
                placeholder={null}
              />
              <CampoSelect
                name="discapacidad"
                label="Discapacidad"
                options={SI_NO_OPTIONS}
                showClear
                placeholder={null}
              />
              <CampoSelect name="adopcion" label="Adopción" options={SI_NO_OPTIONS} showClear placeholder={null} />
              <CampoSelect name="deducible" label="Deducible" options={SI_NO_OPTIONS} showClear placeholder={null} />
              <CampoTexto name="porcentaje" label="Porcentaje" type="number" />
            </div>
            <div className="sub-form-actions">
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

        <div className="sub-tab-header">
          {!showForm && <Button label="Nuevo familiar" icon="fa-solid fa-plus" size="small" onClick={openNew} />}
        </div>

        <DataTable
          removableSort
          value={familiares}
          loading={loading}
          emptyMessage="No hay familiares registrados"
          size="small"
          stripedRows
        >
          <Column sortable field="id" header="Familiar" style={{ width: '90px' }} />
          <Column field="parentesco" header="Parentesco" sortable style={{ width: '130px' }} />
          <Column field="apellido" header="Apellido" sortable />
          <Column field="nombre" header="Nombre" sortable />
          <Column body={edadTemplate} header="Edad" style={{ width: '80px' }} />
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
