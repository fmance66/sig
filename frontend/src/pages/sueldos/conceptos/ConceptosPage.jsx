import { useState, useMemo } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { Checkbox } from 'primereact/checkbox';
import { confirmDialog } from 'primereact/confirmdialog';
import { TabView, TabPanel } from 'primereact/tabview';
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { requerido } from '../../../utils/esquemas';
import { CampoCheckbox, CampoSelect, CampoTextarea, CampoTexto } from '../../../components/form/Campos';
import BuscadorTabla from '../../../components/BuscadorTabla';
import * as api from '../../../api/conceptos';
import { useConceptos, useInvalidarConceptos } from '../../../api/conceptos';
import { useEmpresa } from '../../../context/EmpresaContext';
import ConceptoClasesTab from './ConceptoClasesTab';
import BotonVolver from '../../../components/BotonVolver';
import './conceptos.css';
import { useNotificar } from '../../../context/NotificacionesContext';
import { useRecordado } from '../../../utils/useRecordado';
import { contarFiltradas } from '../../../utils/contarFiltradas';
import { ordenarNumeros } from '../../../utils/ordenarNumeros';

const COLUMNA_OPTIONS = [
  { label: 'Remunerativo', value: 'REMUNERATIVO' },
  { label: 'No Remunerativo', value: 'NO_REMUNERATIVO' },
  { label: 'Descuento', value: 'DESCUENTO' },
  { label: 'Contribución', value: 'CONTRIBUCION' },
  { label: 'Auxiliar', value: 'AUXILIAR' },
];

const EMPTY_FORM = {
  id: '',
  id_afip: '',
  descripcion: '',
  columna: 'REMUNERATIVO',
  simbolo_unidad: '',
  decimales_unidad: '',
  unidad_visible: true,
  simbolo_unitario: '',
  decimales_unitario: '',
  unitario_visible: true,
  simbolo_afip: '',
  campo_unidad: false,
  leyenda_unidad: '',
  campo_importe: false,
  leyenda_importe: '',
  formula_unidad: '',
  formula_importe: '',
  formula_unitario: '',
  formula_condicion: '',
  activo: true,
  orden: '',
  clase: null,
  aporte_sipa: false,
  aporte_inssjyp: false,
  aporte_obrasocial: false,
  aporte_fsr: false,
  aporte_uatre: false,
  aporte_diferencial: false,
  aporte_regespecial: false,
  aporte_renatre: false,
  aporte_libre1: false,
  aporte_libre2: false,
  contribucion_sipa: false,
  contribucion_inssjyp: false,
  contribucion_obrasocial: false,
  contribucion_fsr: false,
  contribucion_renatre: false,
  contribucion_aaff: false,
  contribucion_fne: false,
  contribucion_lrt: false,
  contribucion_libre1: false,
  contribucion_libre2: false,
  repetible: false,
};

const LSD_FIELDS = [
  'aporte_sipa',
  'aporte_inssjyp',
  'aporte_obrasocial',
  'aporte_fsr',
  'aporte_uatre',
  'aporte_diferencial',
  'aporte_regespecial',
  'aporte_renatre',
  'aporte_libre1',
  'aporte_libre2',
  'contribucion_sipa',
  'contribucion_inssjyp',
  'contribucion_obrasocial',
  'contribucion_fsr',
  'contribucion_renatre',
  'contribucion_aaff',
  'contribucion_fne',
  'contribucion_lrt',
  'contribucion_libre1',
  'contribucion_libre2',
  'repetible',
];

function balanceadas(texto) {
  let balance = 0;
  for (const ch of texto) {
    if (ch === '(') balance++;
    if (ch === ')') balance--;
    if (balance < 0) return false;
  }
  return balance === 0;
}

const SIN_REGISTROS = [];

const esquemaConcepto = z.looseObject({
  id: requerido('El código es requerido'),
  descripcion: requerido('El nombre es requerido'),
});

const APORTES = [
  ['aporte_sipa', 'SIPA'],
  ['aporte_inssjyp', 'INSSJyP'],
  ['aporte_obrasocial', 'OS'],
  ['aporte_fsr', 'FSR'],
  ['aporte_uatre', 'UATRE'],
  ['aporte_diferencial', 'Diferencial'],
  ['aporte_regespecial', 'Reg. Esp.'],
  ['aporte_renatre', 'RENATEA'],
  ['aporte_libre1', 'Libre 1'],
  ['aporte_libre2', 'Libre 2'],
];

const CONTRIBUCIONES = [
  ['contribucion_sipa', 'SIPA'],
  ['contribucion_inssjyp', 'INSSJyP'],
  ['contribucion_obrasocial', 'OS'],
  ['contribucion_fsr', 'FSR'],
  ['contribucion_renatre', 'RENATRE'],
  ['contribucion_aaff', 'AAFF'],
  ['contribucion_fne', 'FNE'],
  ['contribucion_lrt', 'LRT'],
  ['contribucion_libre1', 'Libre 1'],
  ['contribucion_libre2', 'Libre 2'],
];

// Casilla del tab LSD: el label envuelve la casilla (clase lsd-check), no es un form-field.
function CasillaLsd({ control, name, children }) {
  return (
    <label className="lsd-check">
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <Checkbox inputId={name} checked={!!field.value} onChange={e => field.onChange(e.checked)} />
        )}
      />
      {children}
    </label>
  );
}

const CAMPOS_BUSQUEDA = ['id', 'descripcion', 'clase'];

export default function ConceptosPage() {
  const { empresa } = useEmpresa();
  const { data: conceptos = SIN_REGISTROS, isLoading: loading } = useConceptos(empresa?.id, {
    errorMessage: 'No se pudieron cargar los conceptos',
  });
  const invalidar = useInvalidarConceptos();
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [columnaFiltro, setColumnaFiltro] = useRecordado('columnaFiltro', null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaConcepto), defaultValues: EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [loadingForm, setLoadingForm] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const toast = useNotificar();

  const registrosFiltrados = useMemo(() => {
    if (!columnaFiltro) return conceptos;
    return conceptos.filter(c => c.columna === columnaFiltro);
  }, [conceptos, columnaFiltro]);

  function openNew() {
    form.reset(EMPTY_FORM);
    setEditMode(false);
    setActiveTab(0);
    setDialogVisible(true);
  }

  async function openEdit(row) {
    setEditMode(true);
    setActiveTab(0);
    setDialogVisible(true);
    setLoadingForm(true);
    try {
      const [conceptoRes, lsdRes] = await Promise.all([
        api.getConcepto(row.id, empresa.id),
        api.getConceptoLsd(row.id, empresa.id),
      ]);
      const c = conceptoRes.data.resultado;
      const lsd = lsdRes.data.resultado ?? {};
      const next = { id: c.id ?? '' };
      Object.keys(EMPTY_FORM).forEach(k => {
        if (k === 'id') return;
        if (LSD_FIELDS.includes(k)) next[k] = lsd[k] ?? false;
        else next[k] = c[k] ?? EMPTY_FORM[k];
      });
      form.reset(next);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el concepto' });
      setDialogVisible(false);
    } finally {
      setLoadingForm(false);
    }
  }

  function seleccionarTodosLsd(checked) {
    LSD_FIELDS.forEach(f => form.setValue(f, checked, { shouldDirty: true }));
  }

  function handleValidar(nombreCampo) {
    const texto = form.getValues(nombreCampo) ?? '';
    if (!texto.trim()) {
      toast.current.show({ severity: 'warn', summary: 'Fórmula vacía', detail: 'No hay nada para validar' });
      return;
    }
    if (!balanceadas(texto)) {
      toast.current.show({
        severity: 'error',
        summary: 'Fórmula inválida',
        detail: 'Los paréntesis no están balanceados',
      });
      return;
    }
    toast.current.show({
      severity: 'success',
      summary: 'OK',
      detail: 'Sintaxis básica correcta (no valida el motor de cálculo real)',
    });
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const payload = {};
      Object.keys(EMPTY_FORM).forEach(k => {
        if (k === 'id' || LSD_FIELDS.includes(k)) return;
        payload[k] = valores[k];
      });

      let conceptoId = valores.id;
      if (editMode) {
        await api.updateConcepto(valores.id, empresa.id, payload);
      } else {
        const res = await api.createConcepto({ id: valores.id, empresa: empresa.id, ...payload });
        conceptoId = res.data.resultado.id;
      }

      const lsdPayload = {};
      LSD_FIELDS.forEach(f => {
        lsdPayload[f] = valores[f];
      });
      await api.updateConceptoLsd(conceptoId, empresa.id, lsdPayload);

      toast.current.show({
        severity: 'success',
        summary: 'OK',
        detail: editMode ? 'Concepto actualizado' : 'Concepto creado',
      });
      setDialogVisible(false);
      invalidar(empresa.id);
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  });

  const [campoUnidad, campoImporte, clase] = useWatch({
    control: form.control,
    name: ['campo_unidad', 'campo_importe', 'clase'],
  });
  const todosLsd = useWatch({ control: form.control, name: LSD_FIELDS }).every(Boolean);

  const botonValidar = campo => (
    <Button
      label="Validar"
      icon="fa-solid fa-circle-check"
      size="small"
      className="p-button-text"
      onClick={() => handleValidar(campo)}
    />
  );

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar el concepto "${row.descripcion || row.id}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteConcepto(row.id, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Concepto eliminado' });
          invalidar(empresa.id);
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

  const activoTemplate = row =>
    row.activo ? (
      <i className="fa-solid fa-check text-(--sig-exito)" />
    ) : (
      <i className="fa-solid fa-xmark text-(--sig-peligro)" />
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
      <div className="flex gap-3 items-center">
        <BuscadorTabla value={globalFilter} onChange={setGlobalFilter} />
        <Dropdown
          value={columnaFiltro}
          options={COLUMNA_OPTIONS}
          onChange={e => setColumnaFiltro(e.value)}
          placeholder="Columna"
          showClear
          style={{ width: '210px' }}
        />
      </div>
      <Button label="Agregar concepto" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = registrosFiltrados.length > 10;
  const totalRegistros = (
    <span className="total-registros">
      Total: {contarFiltradas(registrosFiltrados, globalFilter, CAMPOS_BUSQUEDA)} registros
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
      <Button label="Aceptar" icon="fa-solid fa-check" onClick={handleSave} loading={saving} disabled={loadingForm} />
    </div>
  );

  return (
    <div className="page-conceptos">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-tags" /> Conceptos de liquidación
        </h2>
      </div>

      <DataTable
        value={registrosFiltrados}
        loading={loading}
        paginator={hasPaginator}
        rows={10}
        rowsPerPageOptions={[10, 25, 50, 100]}
        paginatorRight={totalRegistros}
        globalFilter={globalFilter}
        globalFilterFields={CAMPOS_BUSQUEDA}
        header={tableHeader}
        emptyMessage="No hay conceptos registrados"
        size="small"
        stripedRows
        removableSort
      >
        <Column field="id" header="Código" sortable style={{ width: '90px' }} />
        <Column field="descripcion" header="Concepto" sortable />
        <Column field="columna" header="Columna" sortable style={{ width: '150px' }} />
        <Column sortable field="simbolo_unidad" header="Símbolo" style={{ width: '90px' }} />
        <Column sortFunction={ordenarNumeros} field="orden" header="Orden" sortable style={{ width: '90px' }} />
        <Column
          sortable
          sortField="activo"
          body={activoTemplate}
          header="Activo"
          style={{ width: '80px', textAlign: 'center' }}
        />
        <Column
          body={accionesTemplate}
          header="Acciones"
          alignHeader="center"
          style={{ width: '90px', textAlign: 'center' }}
        />
      </DataTable>

      <Dialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        header={editMode ? 'Modificar concepto' : 'Agregar concepto'}
        footer={dialogFooter}
        style={{ width: '900px' }}
        contentStyle={{ maxHeight: '78vh', overflowY: 'auto' }}
        onShow={() => document.querySelector('.p-dialog-content')?.scrollTo(0, 0)}
        modal
        draggable={false}
        resizable={false}
      >
        <FormProvider {...form}>
          <form className="form-grid" onSubmit={handleSave}>
            {!editMode && <CampoTexto name="id" label="Concepto (código)" required />}
            <div className="form-row-12">
              <CampoTexto name="descripcion" label="Nombre" required span={10} />
              <CampoCheckbox name="activo" label="Activo" span={2} />
            </div>
            <CampoSelect name="columna" label="Columna Recibo" options={COLUMNA_OPTIONS} showClear placeholder={null} />
            <CampoTexto name="id_afip" label="Código AFIP" />
            <CampoTexto name="simbolo_afip" label="Símbolo AFIP" />
            <CampoTexto name="orden" label="Orden" type="number" />

            <div className="form-row-12">
              <CampoTexto name="simbolo_unidad" label="Símbolo Unidad" span={5} />
              <CampoTexto name="decimales_unidad" label="Decimales Unidad" type="number" span={5} />
              <CampoCheckbox name="unidad_visible" label="Unidad Visible" span={2} />
            </div>

            <div className="form-row-12">
              <CampoTexto name="simbolo_unitario" label="Símbolo Unitario" span={5} />
              <CampoTexto name="decimales_unitario" label="Decimales Unitario" span={5} />
              <CampoCheckbox name="unitario_visible" label="Valor Unitario Visible" span={2} />
            </div>

            <div className="form-row-12">
              <CampoTexto name="leyenda_unidad" label="Leyenda Unidad" span={10} disabled={!campoUnidad} />
              <CampoCheckbox name="campo_unidad" label="Unidad x Teclado" span={2} />
            </div>
            <div className="form-row-12">
              <CampoTexto name="leyenda_importe" label="Leyenda Importe" span={10} disabled={!campoImporte} />
              <CampoCheckbox name="campo_importe" label="Importe x Teclado" span={2} />
            </div>
          </form>

          <TabView activeIndex={activeTab} onTabChange={e => setActiveTab(e.index)} className="conceptos-tabs">
            <TabPanel header="Fórmulas">
              <CampoTextarea
                name="formula_unidad"
                label="Fórmula de Unidad"
                full
                rows={4}
                acciones={botonValidar('formula_unidad')}
              />
              <CampoTextarea
                className="mt-3!"
                name="formula_importe"
                label="Fórmula de Importe"
                full
                rows={4}

                acciones={botonValidar('formula_importe')}
              />
            </TabPanel>

            <TabPanel header="Condiciones">
              <CampoTextarea
                name="formula_unitario"
                label="Fórmula Valor Unitario"
                full
                rows={4}
                acciones={botonValidar('formula_unitario')}
              />
              <CampoTextarea
                className="mt-3!"
                name="formula_condicion"
                label="Fórmula de Condición"
                full
                rows={4}

                acciones={botonValidar('formula_condicion')}
              />
            </TabPanel>

            <TabPanel header="Clases">
              <ConceptoClasesTab
                clase={clase}
                onChange={v => form.setValue('clase', v, { shouldDirty: true })}
                toast={toast}
              />
            </TabPanel>

            <TabPanel header="LSD">
              <div className="lsd-grid">
                <div className="lsd-row">
                  <span className="lsd-row-title">Aportes</span>
                  {APORTES.map(([campo, label]) => (
                    <CasillaLsd key={campo} control={form.control} name={campo}>
                      {label}
                    </CasillaLsd>
                  ))}
                </div>
                <div className="lsd-row">
                  <span className="lsd-row-title">Contribuciones</span>
                  {CONTRIBUCIONES.map(([campo, label]) => (
                    <CasillaLsd key={campo} control={form.control} name={campo}>
                      {label}
                    </CasillaLsd>
                  ))}
                </div>
                <div className="lsd-row">
                  <CasillaLsd control={form.control} name="repetible">
                    Concepto Repetible
                  </CasillaLsd>
                  <label className="lsd-check">
                    <Checkbox checked={todosLsd} onChange={e => seleccionarTodosLsd(e.checked)} />
                    Seleccionar Todos
                  </label>
                </div>
              </div>
            </TabPanel>
          </TabView>
        </FormProvider>
      </Dialog>
    </div>
  );
}
