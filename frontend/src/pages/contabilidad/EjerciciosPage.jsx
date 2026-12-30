import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Checkbox } from 'primereact/checkbox';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/ejercicios';
import { useEjercicios, useInvalidarEjercicios } from '../../api/ejercicios';
import { useEmpresa } from '../../context/EmpresaContext';
import { toDate, toIsoDate } from '../../utils/dates';
import BotonVolver from '../../components/BotonVolver';
import './contabilidad.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoFecha, CampoSelect, CampoTexto } from '../../components/form/Campos';
import { useRecordado } from '../../utils/useRecordado';
import { contarFiltradas } from '../../utils/contarFiltradas';

const ESTADO_OPTIONS = [
  { label: 'Abierto', value: 'ABIERTO' },
  { label: 'Cerrado', value: 'CERRADO' },
  { label: 'Activo', value: 'ACTIVO' },
];
const CODIFICACION_OPTIONS = [
  { label: 'Jerarquía', value: 'JERARQUIA' },
  { label: 'Cuenta', value: 'CUENTA' },
];
const ORDENAMIENTO_OPTIONS = [
  { label: 'Jerarquía', value: 'JERARQUIA' },
  { label: 'Movimiento', value: 'MOVIMIENTO' },
];

const EMPTY_FORM = {
  id: '',
  descripcion: '',
  fecha_desde: null,
  fecha_hasta: null,
  estado: 'ABIERTO',
  codificacion: 'JERARQUIA',
  ordenamiento: 'MOVIMIENTO',
  leyenda_asiento: true,
  leyenda_cuenta: false,
  secuencia: '',
};

const SIN_REGISTROS = [];

const esquemaForm = z.looseObject({
  id: requerido('El código es requerido'),
});

const CAMPOS_BUSQUEDA = ['id', 'descripcion'];

export default function EjerciciosPage() {
  const { empresa } = useEmpresa();
  const { data: ejercicios = SIN_REGISTROS, isLoading: loading } = useEjercicios(empresa?.id, {
    errorMessage: 'No se pudo cargar el listado de ejercicios',
  });
  const invalidar = useInvalidarEjercicios();
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const valores = useWatch({ control: form.control });
  const [saving, setSaving] = useState(false);
  const toast = useNotificar();

  function openNew() {
    form.reset(EMPTY_FORM);
    setEditMode(false);
    setDialogVisible(true);
  }

  function openEdit(row) {
    form.reset({
      id: row.id,
      descripcion: row.descripcion ?? '',
      fecha_desde: toDate(row.fecha_desde),
      fecha_hasta: toDate(row.fecha_hasta),
      estado: row.estado ?? 'ABIERTO',
      codificacion: row.codificacion ?? 'JERARQUIA',
      ordenamiento: row.ordenamiento ?? 'MOVIMIENTO',
      leyenda_asiento: row.leyenda_asiento ?? true,
      leyenda_cuenta: row.leyenda_cuenta ?? false,
      secuencia: row.secuencia ?? '',
    });
    setEditMode(true);
    setDialogVisible(true);
  }

  function handleFieldChange(name, value) {
    form.setValue(name, value);
  }

  const handleSave = form.handleSubmit(async valores => {
    if (!valores.fecha_desde || !valores.fecha_hasta) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Las fechas desde/hasta son requeridas' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        descripcion: valores.descripcion,
        fecha_desde: toIsoDate(valores.fecha_desde),
        fecha_hasta: toIsoDate(valores.fecha_hasta),
        estado: valores.estado,
        codificacion: valores.codificacion,
        ordenamiento: valores.ordenamiento,
        leyenda_asiento: valores.leyenda_asiento,
        leyenda_cuenta: valores.leyenda_cuenta,
        secuencia: valores.secuencia,
      };
      if (editMode) {
        await api.updateEjercicio(valores.id, empresa.id, payload);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Ejercicio actualizado' });
      } else {
        await api.createEjercicio({ id: valores.id, empresa: empresa.id, ...payload });
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Ejercicio creado' });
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
      message: `¿Está seguro de eliminar el ejercicio "${row.descripcion || row.id}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteEjercicio(row.id, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Ejercicio eliminado' });
          invalidar(empresa.id);
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

  const estadoTemplate = row => {
    const icon = row.estado === 'CERRADO' ? 'fa-lock' : 'fa-lock-open';
    return (
      <span>
        <i className={`fa-solid ${icon} mr-[0.4rem]`} />
        {row.estado}
      </span>
    );
  };

  const fechaTemplate = (row, field) => (row[field] ? new Date(row[field]).toLocaleDateString('es-AR') : '—');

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
      <Button label="Agregar ejercicio" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = ejercicios.length > 10;
  const totalRegistros = (
    <span className="total-registros">
      Total: {contarFiltradas(ejercicios, globalFilter, CAMPOS_BUSQUEDA)} registros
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
      <div className="page-contabilidad">
        <div className="page-header-row">
          <BotonVolver />
          <h2 className="page-title">
            <i className="fa-solid fa-table-cells" /> Ejercicios
          </h2>
        </div>

        <DataTable
          value={ejercicios}
          loading={loading}
          paginator={hasPaginator}
          rows={10}
          rowsPerPageOptions={[10, 15, 25, 50]}
          paginatorRight={totalRegistros}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          emptyMessage="No hay ejercicios registrados"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="id" header="Ejercicio" sortable style={{ width: '120px' }} />
          <Column field="descripcion" header="Descripción" sortable />
          <Column
            sortable
            sortField="fecha_desde"
            body={row => fechaTemplate(row, 'fecha_desde')}
            header="Fecha Desde"
            style={{ width: '120px' }}
          />
          <Column
            sortable
            sortField="fecha_hasta"
            body={row => fechaTemplate(row, 'fecha_hasta')}
            header="Fecha Hasta"
            style={{ width: '120px' }}
          />
          <Column sortable sortField="estado" body={estadoTemplate} header="Estado" style={{ width: '130px' }} />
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
          header={editMode ? 'Modificar ejercicio' : 'Agregar ejercicio'}
          footer={dialogFooter}
          style={{ width: '700px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <div className="form-grid">
            {!editMode && <CampoTexto name="id" label="Ejercicio" required />}
            <CampoTexto name="descripcion" label="Descripción" />
            <CampoFecha
              name="fecha_desde"
              label="Fecha Desde"
              required
              dateFormat="dd/mm/yy"
              showIcon
              showButtonBar={false}
            />
            <CampoFecha
              name="fecha_hasta"
              label="Fecha Hasta"
              required
              dateFormat="dd/mm/yy"
              showIcon
              showButtonBar={false}
            />
            <CampoSelect name="estado" label="Estado" options={ESTADO_OPTIONS} placeholder={null} />
            <CampoTexto name="secuencia" label="Secuencia" type="number" />
            <CampoSelect name="codificacion" label="Codificación" options={CODIFICACION_OPTIONS} placeholder={null} />
            <CampoSelect name="ordenamiento" label="Ordenamiento" options={ORDENAMIENTO_OPTIONS} placeholder={null} />
            <div className="form-field form-field--checkbox">
              <label className="checkbox-label">
                <Checkbox
                  checked={!!valores.leyenda_asiento}
                  onChange={e => handleFieldChange('leyenda_asiento', e.checked)}
                />
                Leyenda por asiento
              </label>
            </div>
            <div className="form-field form-field--checkbox">
              <label className="checkbox-label">
                <Checkbox
                  checked={!!valores.leyenda_cuenta}
                  onChange={e => handleFieldChange('leyenda_cuenta', e.checked)}
                />
                Leyenda por cuenta
              </label>
            </div>
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
