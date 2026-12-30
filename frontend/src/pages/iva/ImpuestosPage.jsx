import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/ivaImpuestos';
import { useImpuestos, useInvalidarImpuestos } from '../../api/ivaImpuestos';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import './iva.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoCheckbox, CampoNumero, CampoSelect, CampoTexto } from '../../components/form/Campos';
import { useRecordado } from '../../utils/useRecordado';
import { ordenarNumeros } from '../../utils/ordenarNumeros';
import { contarFiltradas } from '../../utils/contarFiltradas';

const TIPO_OPTIONS = [
  { label: 'Neto', value: 'NETO' },
  { label: 'Exento', value: 'EXENTO' },
  { label: 'No Gravado', value: 'NO_GRAVADO' },
  { label: 'IVA', value: 'IVA' },
  { label: 'Impuesto 1', value: 'IMPUESTO_1' },
  { label: 'Impuesto 2', value: 'IMPUESTO_2' },
  { label: 'Impuesto 3', value: 'IMPUESTO_3' },
  { label: 'Impuesto 4', value: 'IMPUESTO_4' },
  { label: 'Impuesto 5', value: 'IMPUESTO_5' },
  { label: 'Impuesto 6', value: 'IMPUESTO_6' },
  { label: 'Impuesto 7', value: 'IMPUESTO_7' },
  { label: 'Impuesto 8', value: 'IMPUESTO_8' },
  { label: 'Impuesto 9', value: 'IMPUESTO_9' },
  { label: 'Auxiliar', value: 'AUXILIAR' },
];
const CALCULO_OPTIONS = [
  { label: 'Importe', value: 'IMPORTE' },
  { label: 'Impuesto', value: 'IMPUESTO' },
  { label: 'Interno', value: 'INTERNO' },
  { label: 'Comisión', value: 'COMISION' },
];
const APLICACION_OPTIONS = [
  { label: 'Comprobante', value: 'COMPROBANTE' },
  { label: 'Persona', value: 'PERSONA' },
  { label: 'Producto', value: 'PRODUCTO' },
];

const EMPTY_FORM = {
  id: '',
  nombre: '',
  tipo: null,
  alicuota: null,
  importe: null,
  formula_alicuota: '',
  formula_importe: '',
  calculo: null,
  alias: '',
  color: '',
  columna: '',
  shortcut: '',
  orden: '',
  grupo: '',
  provincia: '',
  ddjj_iva: false,
  aplicacion: null,
};

const SIN_REGISTROS = [];

const esquemaForm = z.looseObject({
  id: requerido('El código es requerido'),
  nombre: requerido('El nombre es requerido'),
});

const CAMPOS_BUSQUEDA = ['id', 'nombre', 'alias'];

export default function ImpuestosPage() {
  const { empresa } = useEmpresa();
  const { data: registros = SIN_REGISTROS, isLoading: loading } = useImpuestos(empresa?.id, {
    errorMessage: 'No se pudo cargar el listado de impuestos',
  });
  const invalidar = useInvalidarImpuestos();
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
      id: row.id,
      nombre: row.nombre ?? '',
      tipo: row.tipo ?? null,
      alicuota: row.alicuota ?? null,
      importe: row.importe ?? null,
      formula_alicuota: row.formula_alicuota ?? '',
      formula_importe: row.formula_importe ?? '',
      calculo: row.calculo ?? null,
      alias: row.alias ?? '',
      color: row.color ?? '',
      columna: row.columna ?? '',
      shortcut: row.shortcut ?? '',
      orden: row.orden ?? '',
      grupo: row.grupo ?? '',
      provincia: row.provincia ?? '',
      ddjj_iva: row.ddjj_iva ?? false,
      aplicacion: row.aplicacion ?? null,
    });
    setEditMode(true);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const payload = { ...valores };
      delete payload.id;
      if (editMode) {
        await api.updateImpuesto(valores.id, empresa.id, payload);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Impuesto actualizado' });
      } else {
        await api.createImpuesto({ id: valores.id, empresa: empresa.id, ...payload });
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Impuesto creado' });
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
      message: `¿Está seguro de eliminar el impuesto "${row.nombre}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteImpuesto(row.id, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Impuesto eliminado' });
          invalidar(empresa.id);
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

  const colorTemplate = row => (
    <div className="flex items-center gap-[0.4rem]">
      {row.color && (
        <span className="size-[0.85rem] rounded-[3px] border border-(--sig-borde)" style={{ background: row.color }} />
      )}
      {row.color || '—'}
    </div>
  );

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
      <Button label="Agregar impuesto" icon="fa-solid fa-plus" size="small" onClick={openNew} />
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
            <i className="fa-solid fa-percent" /> Impuestos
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
          emptyMessage="No hay impuestos registrados"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="id" header="Código" sortable style={{ width: '90px' }} />
          <Column field="nombre" header="Nombre" sortable />
          <Column field="tipo" header="Tipo" sortable style={{ width: '130px' }} />
          <Column
            field="alicuota"
            body={r => (r.alicuota != null ? `${r.alicuota}%` : '—')}
            header="Alícuota"
            sortable
            sortFunction={ordenarNumeros}
            style={{ width: '100px' }}
          />
          <Column body={colorTemplate} header="Color" style={{ width: '110px' }} />
          <Column field="orden" header="Orden" sortFunction={ordenarNumeros} sortable style={{ width: '90px' }} />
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
          header={editMode ? 'Modificar impuesto' : 'Agregar impuesto'}
          footer={dialogFooter}
          style={{ width: '800px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <div className="form-grid">
            {!editMode && <CampoTexto name="id" label="Código" required />}
            <CampoTexto name="nombre" label="Nombre" required full />
            <CampoSelect name="tipo" label="Tipo" options={TIPO_OPTIONS} showClear filter placeholder={null} />
            <CampoSelect name="calculo" label="Cálculo" options={CALCULO_OPTIONS} showClear placeholder={null} />
            <CampoSelect
              name="aplicacion"
              label="Aplicación"
              options={APLICACION_OPTIONS}
              showClear
              placeholder={null}
            />
            <CampoNumero name="alicuota" label="Alícuota" suffix="%" minFractionDigits={0} maxFractionDigits={2} />
            <CampoNumero name="importe" label="Importe" mode="decimal" minFractionDigits={2} maxFractionDigits={2} />
            <CampoTexto name="alias" label="Alias" />
            <CampoTexto name="formula_alicuota" label="Fórmula Alícuota" />
            <CampoTexto name="formula_importe" label="Fórmula Importe" />
            <div className="form-row-12">
              <CampoTexto name="columna" label="Columna" span={4} />
              <CampoTexto name="shortcut" label="Shortcut" span={4} />
              <CampoTexto name="orden" label="Orden" span={4} type="number" />
            </div>
            <CampoTexto name="grupo" label="Grupo" />
            <CampoTexto name="provincia" label="Provincia" />
            <div className="form-row-12">
              <CampoTexto name="color" label="Color" span={10} placeholder="#RRGGBB" />
              <CampoCheckbox name="ddjj_iva" label="DDJJ IVA" span={2} />
            </div>
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
