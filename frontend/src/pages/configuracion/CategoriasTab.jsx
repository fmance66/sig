import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { requerido } from '../../utils/esquemas';
import { ordenarNumeros } from '../../utils/ordenarNumeros';
import { CampoSelect, CampoTexto } from '../../components/form/Campos';
import { useCategorias, useEliminarCategoria, useGuardarCategoria } from '../../api/categorias';
import { useNotificar } from '../../context/NotificacionesContext';
import './CategoriasTab.css';

const SIN_CATEGORIAS = [];

const JORNADAS = [
  { label: 'Completa', value: 'COMPLETA' },
  { label: 'Media', value: 'MEDIA' },
  { label: 'Reducida', value: 'REDUCIDA' },
];

const LIQUIDACIONES = [
  { label: 'Mensual', value: 'MENSUAL' },
  { label: 'Jornal', value: 'JORNAL' },
];

const EMPTY = {
  id: '',
  descripcion: '',
  sueldo: '',
  adicional: '',
  auxiliar: '',
  jornada: null,
  liquidacion: 'MENSUAL',
  orden: '',
};

const esquemaCategoria = z.looseObject({
  id: requerido('El código es requerido'),
  descripcion: requerido('La descripción es requerida'),
});

// La base devuelve los importes como texto con todos los decimales ("780000.000000000000").
const aNumero = v => (v == null || v === '' ? '' : Number(v));
const importe = v =>
  v == null ? '—' : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const etiqueta = (opciones, v) => opciones.find(o => o.value === v)?.label ?? '—';

function usoDe({ empleados, recibos }) {
  return [
    empleados && `${empleados} ${empleados === 1 ? 'empleado' : 'empleados'}`,
    recibos && `${recibos} ${recibos === 1 ? 'recibo' : 'recibos'}`,
  ]
    .filter(Boolean)
    .join(' y ');
}

export default function CategoriasTab({ convenio }) {
  const { data: categorias = SIN_CATEGORIAS, isLoading } = useCategorias(convenio);
  const guardar = useGuardarCategoria(convenio);
  const eliminar = useEliminarCategoria(convenio);
  const [editando, setEditando] = useState(null); // null: tabla; 'nueva' o 'existente': formulario
  const form = useForm({ resolver: zodResolver(esquemaCategoria), defaultValues: EMPTY });
  const toast = useNotificar();

  function openNew() {
    form.reset({ ...EMPTY, orden: Math.max(0, ...categorias.map(c => c.orden ?? 0)) + 1 });
    setEditando('nueva');
  }

  function openEdit(row) {
    form.reset({
      id: row.id,
      descripcion: row.descripcion ?? '',
      sueldo: aNumero(row.sueldo),
      adicional: aNumero(row.adicional),
      auxiliar: aNumero(row.auxiliar),
      jornada: row.jornada ?? null,
      liquidacion: row.liquidacion ?? null,
      orden: row.orden ?? '',
    });
    setEditando('existente');
  }

  const handleSave = form.handleSubmit(valores => {
    const nueva = editando === 'nueva';
    const data = { ...valores, descripcion: valores.descripcion.trim() };
    if (nueva) data.id = valores.id.trim();
    guardar.mutate(
      { id: nueva ? null : valores.id, data },
      {
        onSuccess: () => {
          toast.current.show({
            severity: 'success',
            summary: 'OK',
            detail: nueva ? 'Categoría agregada' : 'Categoría actualizada',
          });
          setEditando(null);
        },
        onError: err => {
          if (err.response?.status === 409) {
            form.setError('id', { message: 'Ya existe una categoría con ese código' }, { shouldFocus: true });
            return;
          }
          toast.current.show({
            severity: 'error',
            summary: 'Error',
            detail: err.response?.data?.mensaje || 'Error al guardar',
          });
        },
      },
    );
  });

  function handleDelete(row) {
    const nombre = row.descripcion || row.id;
    const uso = usoDe(row);
    if (uso) {
      toast.current.show({
        severity: 'warn',
        summary: 'Atención',
        detail: `No se puede eliminar "${nombre}": tiene ${uso}`,
      });
      return;
    }
    confirmDialog({
      message: `¿Está seguro de eliminar la categoría "${nombre}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: () =>
        eliminar.mutate(row.id, {
          onSuccess: () => toast.current.show({ severity: 'success', summary: 'OK', detail: 'Categoría eliminada' }),
          onError: err =>
            toast.current.show({
              severity: 'error',
              summary: 'Error',
              detail: err.response?.data?.mensaje || 'No se pudo eliminar',
            }),
        }),
    });
  }

  if (!convenio) {
    return (
      <div className="tab-empty-msg">
        <i className="fa-solid fa-circle-info" />
        <span>Guardá primero el convenio para cargar sus categorías.</span>
      </div>
    );
  }

  if (editando) {
    const nueva = editando === 'nueva';
    return (
      <FormProvider {...form}>
        <form onSubmit={handleSave} noValidate>
          <h3 className="convenio-categorias-titulo">{nueva ? 'Agregar' : 'Modificar'} categoría</h3>
          <div className="form-grid">
            <CampoTexto name="id" label="Código" required={nueva} disabled={!nueva} maxLength={20} />
            <CampoTexto name="descripcion" label="Descripción" required maxLength={100} />
            <CampoTexto name="sueldo" label="Sueldo" type="number" step="any" />
            <CampoTexto name="adicional" label="Adicional" type="number" step="any" />
            <CampoTexto name="auxiliar" label="Auxiliar" type="number" step="any" />
            <CampoSelect name="jornada" label="Jornada" options={JORNADAS} placeholder="Seleccionar" showClear />
            <CampoSelect
              name="liquidacion"
              label="Liquidación"
              options={LIQUIDACIONES}
              placeholder="Seleccionar"
              showClear
            />
            <CampoTexto name="orden" label="Orden" type="number" />
          </div>
          <div className="convenio-categorias-acciones">
            <Button
              type="button"
              label="Cancelar"
              icon="fa-solid fa-xmark"
              className="p-button-text"
              onClick={() => setEditando(null)}
              disabled={guardar.isPending}
            />
            <Button
              type="submit"
              label={nueva ? 'Agregar categoría' : 'Guardar categoría'}
              icon="fa-solid fa-check"
              loading={guardar.isPending}
            />
          </div>
        </form>
      </FormProvider>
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

  const columnaNumero = (field, header, body) => (
    <Column field={field} header={header} body={body} sortable sortFunction={ordenarNumeros} align="right" />
  );

  return (
    <>
      <div className="convenio-categorias-cabecera">
        <span className="total-registros">Total: {categorias.length} registros</span>
        <Button label="Agregar categoría" icon="fa-solid fa-plus" size="small" onClick={openNew} disabled={isLoading} />
      </div>
      <DataTable
        value={categorias}
        loading={isLoading}
        emptyMessage="Este convenio todavía no tiene categorías"
        size="small"
        stripedRows
        removableSort
        scrollable
        scrollHeight="50vh"
      >
        <Column field="id" header="Código" sortable />
        <Column field="descripcion" header="Descripción" sortable />
        {columnaNumero('sueldo', 'Sueldo', row => importe(row.sueldo))}
        {columnaNumero('adicional', 'Adicional', row => importe(row.adicional))}
        {columnaNumero('auxiliar', 'Auxiliar', row => importe(row.auxiliar))}
        <Column field="jornada" header="Jornada" body={row => etiqueta(JORNADAS, row.jornada)} sortable />
        <Column
          field="liquidacion"
          header="Liquidación"
          body={row => etiqueta(LIQUIDACIONES, row.liquidacion)}
          sortable
        />
        {columnaNumero('orden', 'Orden')}
        {columnaNumero('empleados', 'Empleados')}
        <Column
          body={accionesTemplate}
          header="Acciones"
          alignHeader="center"
          style={{ width: '90px', textAlign: 'center' }}
        />
      </DataTable>
    </>
  );
}
