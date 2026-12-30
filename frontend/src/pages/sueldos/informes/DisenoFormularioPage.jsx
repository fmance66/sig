import { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Checkbox } from 'primereact/checkbox';
import { confirmDialog } from 'primereact/confirmdialog';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { requerido } from '../../../utils/esquemas';
import { CampoCheckbox, CampoColor, CampoSelect, CampoTexto } from '../../../components/form/Campos';
import { useEmpresa } from '../../../context/EmpresaContext';
import BuscadorTabla from '../../../components/BuscadorTabla';
import BotonVolver from '../../../components/BotonVolver';
import './informes.css';
import { useNotificar } from '../../../context/NotificacionesContext';
import { useRecordado } from '../../../utils/useRecordado';
import { contarFiltradas } from '../../../utils/contarFiltradas';
import { ordenarNumeros } from '../../../utils/ordenarNumeros';

const ORIENTACION_OPTIONS = [
  { label: 'Vertical', value: 'VERTICAL' },
  { label: 'Horizontal', value: 'HORIZONTAL' },
];
const PAGINA_OPTIONS = ['A4', 'A5', 'TICKET', 'LEGAL', 'LETTER', 'CUSTOM'].map(v => ({ label: v, value: v }));

const ALIGNMENT_OPTIONS = [
  { label: '(por defecto: izquierda)', value: '' },
  { label: 'Izquierda', value: 'LEFT' },
  { label: 'Centro', value: 'CENTER' },
  { label: 'Derecha', value: 'RIGHT' },
  { label: 'Justificado', value: 'JUSTIFIED' },
];
const FONT_FAMILIA_OPTIONS = [
  { label: '(por defecto: Helvetica)', value: '' },
  { label: 'Courier', value: 'COURIER' },
  { label: 'Times', value: 'TIMES' },
];
const FONT_PESO_OPTIONS = [
  { label: 'Normal', value: '' },
  { label: 'Negrita', value: 'BOLD' },
];
const CONDICION_SUGERENCIAS = ['TIENE_CATEGORIA', 'ORIGINAL', 'DUPLICADO'];
export const MOTOR_DE_CAJAS = { label: 'Motor de cajas (posiciones configurables)', value: '' };

const EMPTY_FORM = {
  nombre: '',
  descripcion: '',
  orientacion: 'VERTICAL',
  pagina: 'A4',
  margen_superior: '',
  margen_inferior: '',
  margen_izquierdo: '',
  margen_derecho: '',
  columnas: '',
  filas: '',
  copias: '',
  propiedad: '',
  etiquetas: false,
  orden: '',
  modelo_fijo: '',
};
const EMPTY_PARAM = {
  parametro: '',
  descripcion: '',
  texto: '',
  x: '',
  y: '',
  ancho: '',
  alto: '',
  orden: '',
  alignment: '',
  fontFamilia: '',
  fontPeso: '',
  fontTamano: '',
  fontColor: '',
  borderColor: '',
  backgroundColor: '',
  auto_height: false,
  print: true,
  condicion: '',
};

// "r,g,b" (formato legacy, columnas border_color/background_color/color de fuente) <-> hex
// (formato que espera ColorPicker de PrimeReact). Ver disenoComun.js#parseColor en el backend.
function rgbToHex(rgb) {
  const partes = (rgb || '').split(',').map(Number);
  if (partes.length !== 3 || partes.some(Number.isNaN)) return '';
  return partes.map(n => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0')).join('');
}
function hexToRgb(hex) {
  if (!hex) return null;
  const h = hex.replace('#', '');
  if (h.length !== 6) return null;
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `${r},${g},${b}`;
}
// font: "FAMILIA|PESO|TAMANO|COLOR" — ver disenoComun.js#parseFont en el backend.
function parseFontString(raw) {
  const [familia, peso, tamano, color] = (raw || '').split('|');
  return { fontFamilia: familia || '', fontPeso: peso || '', fontTamano: tamano || '', fontColor: rgbToHex(color) };
}
function composeFontString({ fontFamilia, fontPeso, fontTamano, fontColor }) {
  if (!fontFamilia && !fontPeso && !fontTamano && !fontColor) return null;
  const color = fontColor ? hexToRgb(fontColor) : '';
  return [fontFamilia, fontPeso, fontTamano, color || ''].join('|');
}

// Pantalla compartida por "Diseño de Recibos de Sueldo" y "Diseño de Libro
// de Sueldos" — mismo esquema de tablas (cabecera de formulario + grilla de
// parámetros con posición X/Y/Ancho/Alto y estilo). El PDF real interpreta
// estas filas (ver backend/src/pdf/reciboInterprete.js, libroInterprete.js,
// disenoComun.js) — no es solo metadato.
const esquemaFormulario = z.looseObject({
  nombre: requerido('El nombre es requerido'),
  descripcion: requerido('La descripción es requerida'),
});
const esquemaParametro = z.looseObject({ parametro: requerido('El parámetro es requerido') });
const CONDICION_OPTIONS = CONDICION_SUGERENCIAS.map(v => ({ label: v, value: v }));

const CAMPOS_BUSQUEDA = ['nombre', 'descripcion'];

// activoOpcional (libro): solo se activan los formatos fijos y se pueden desactivar; sin
// ninguno activo el PDF combina las secciones del listado.
export default function DisenoFormularioPage({ api, titulo, icono, modelosFijos, activoOpcional = false }) {
  const { empresa } = useEmpresa();
  const [formularios, setFormularios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activando, setActivando] = useState(null);
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const form = useForm({ resolver: zodResolver(esquemaFormulario), defaultValues: EMPTY_FORM });
  const modeloFijo = useWatch({ control: form.control, name: 'modelo_fijo' });
  const [saving, setSaving] = useState(false);

  const [parametros, setParametros] = useState([]);
  const [loadingParametros, setLoadingParametros] = useState(false);
  const [showParamForm, setShowParamForm] = useState(false);
  const paramForm = useForm({ resolver: zodResolver(esquemaParametro), defaultValues: EMPTY_PARAM });
  const [savingParam, setSavingParam] = useState(false);
  const [editParamMode, setEditParamMode] = useState(false);
  const [editParamKey, setEditParamKey] = useState(null);

  const toast = useNotificar();
  const paramFormRef = useRef(null);

  useEffect(() => {
    if (empresa) load();
  }, [empresa?.id]);
  // Al abrir el formulario de un parámetro (nuevo o editar), el modal puede estar
  // scrolleado más abajo (la sub-tabla de parámetros) — sin esto, el form aparece
  // arriba de la tabla y no se nota que se abrió.
  useEffect(() => {
    if (showParamForm) paramFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [showParamForm, editParamKey]);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getAll(empresa.id);
      setFormularios(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el listado' });
    } finally {
      setLoading(false);
    }
  }

  async function loadParametros(id) {
    if (!id) {
      setParametros([]);
      return;
    }
    setLoadingParametros(true);
    try {
      const res = await api.getParametros(id);
      setParametros(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los parámetros' });
    } finally {
      setLoadingParametros(false);
    }
  }

  function openNew() {
    form.reset(EMPTY_FORM);
    setEditMode(false);
    setEditId(null);
    setParametros([]);
    closeParamForm();
    setDialogVisible(true);
  }

  function openEdit(row) {
    form.reset({
      nombre: row.nombre,
      descripcion: row.descripcion ?? '',
      orientacion: row.orientacion ?? 'VERTICAL',
      pagina: row.pagina ?? 'A4',
      margen_superior: row.margen_superior ?? '',
      margen_inferior: row.margen_inferior ?? '',
      margen_izquierdo: row.margen_izquierdo ?? '',
      margen_derecho: row.margen_derecho ?? '',
      columnas: row.columnas ?? '',
      filas: row.filas ?? '',
      copias: row.copias ?? '',
      propiedad: row.propiedad ?? '',
      etiquetas: row.etiquetas ?? false,
      orden: row.orden ?? '',
      modelo_fijo: row.modelo_fijo ?? '',
    });
    setEditMode(true);
    setEditId(row.id);
    closeParamForm();
    setDialogVisible(true);
    loadParametros(row.id);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      if (editMode) {
        await api.update(editId, valores);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Formulario actualizado' });
      } else {
        const res = await api.create({ ...valores, empresa: empresa.id });
        setEditId(res.data.resultado.id);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Formulario creado' });
        setEditMode(true);
      }
      load();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  });

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar el formulario "${row.descripcion || row.nombre}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.remove(row.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Formulario eliminado' });
          load();
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

  function closeParamForm() {
    setShowParamForm(false);
    paramForm.reset(EMPTY_PARAM);
    setEditParamMode(false);
    setEditParamKey(null);
  }

  function openNewParam() {
    paramForm.reset(EMPTY_PARAM);
    setEditParamMode(false);
    setEditParamKey(null);
    setShowParamForm(true);
  }

  function openEditParam(row) {
    paramForm.reset({
      parametro: row.parametro,
      descripcion: row.descripcion ?? '',
      texto: row.texto ?? '',
      x: row.x ?? '',
      y: row.y ?? '',
      ancho: row.ancho ?? '',
      alto: row.alto ?? '',
      orden: row.orden ?? '',
      alignment: row.alignment ?? '',
      ...parseFontString(row.font),
      borderColor: rgbToHex(row.border_color),
      backgroundColor: rgbToHex(row.background_color),
      auto_height: row.auto_height ?? false,
      print: row.print ?? true,
      condicion: row.condicion ?? '',
    });
    setEditParamMode(true);
    setEditParamKey(row.parametro);
    setShowParamForm(true);
  }

  const handleSaveParam = paramForm.handleSubmit(async valores => {
    const payload = {
      parametro: valores.parametro,
      descripcion: valores.descripcion,
      texto: valores.texto,
      x: valores.x,
      y: valores.y,
      ancho: valores.ancho,
      alto: valores.alto,
      orden: valores.orden,
      alignment: valores.alignment,
      font: composeFontString(valores),
      border_color: hexToRgb(valores.borderColor),
      background_color: hexToRgb(valores.backgroundColor),
      auto_height: valores.auto_height,
      print: valores.print,
      condicion: valores.condicion,
    };
    setSavingParam(true);
    try {
      if (editParamMode) {
        await api.updateParametro(editId, editParamKey, payload);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Parámetro actualizado' });
      } else {
        await api.addParametro(editId, payload);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Parámetro agregado' });
      }
      closeParamForm();
      loadParametros(editId);
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSavingParam(false);
    }
  });

  async function handleActivar(row) {
    setActivando(row.id);
    try {
      const activo = !row.activo;
      await api.activar(row.id, activo);
      toast.current.show({
        severity: 'success',
        summary: 'OK',
        detail: activo
          ? `"${row.descripcion || row.nombre}" ahora es el diseño en uso`
          : 'El libro vuelve a armarse con las secciones del listado',
      });
      load();
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo cambiar el diseño en uso' });
    } finally {
      setActivando(null);
    }
  }

  function handleDeleteParam(row) {
    confirmDialog({
      message: `¿Quitar el parámetro "${row.parametro}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.removeParametro(editId, row.parametro);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Parámetro eliminado' });
          loadParametros(editId);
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

  const enUsoTemplate = row =>
    activoOpcional && !row.modelo_fijo ? null : (
      <Checkbox
        checked={row.activo}
        disabled={(row.activo && !activoOpcional) || activando === row.id}
        onChange={() => handleActivar(row)}
      />
    );

  const accionesParamTemplate = row => (
    <div className="acciones-col">
      <Button
        icon="fa-solid fa-pen"
        className="p-button-text p-button-sm"
        tooltip="Modificar"
        tooltipOptions={{ position: 'top' }}
        onClick={() => openEditParam(row)}
      />
      <Button
        icon="fa-solid fa-trash"
        className="p-button-text p-button-sm p-button-danger"
        tooltip="Eliminar"
        tooltipOptions={{ position: 'top' }}
        onClick={() => handleDeleteParam(row)}
      />
    </div>
  );

  const tableHeader = (
    <div className="table-toolbar my-2">
      <BuscadorTabla value={globalFilter} onChange={setGlobalFilter} />
      <Button label="Agregar formulario" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = formularios.length > 10;
  const totalRegistros = (
    <span className="total-registros">
      Total: {contarFiltradas(formularios, globalFilter, CAMPOS_BUSQUEDA)} registros
    </span>
  );

  const dialogFooter = (
    <div className="dialog-footer-btns mt-2">
      <Button
        label="Cerrar"
        icon="fa-solid fa-xmark"
        className="p-button-text"
        onClick={() => setDialogVisible(false)}
        disabled={saving}
      />
      <Button label="Guardar" icon="fa-solid fa-check" onClick={handleSave} loading={saving} />
    </div>
  );

  return (
    <div className="page-informes">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className={icono} /> {titulo}
        </h2>
      </div>

      <DataTable
        value={formularios}
        loading={loading}
        paginator={hasPaginator}
        rows={10}
        rowsPerPageOptions={[10, 15, 25, 50]}
        paginatorRight={totalRegistros}
        globalFilter={globalFilter}
        globalFilterFields={CAMPOS_BUSQUEDA}
        header={tableHeader}
        emptyMessage="No hay formularios registrados"
        size="small"
        stripedRows
        removableSort
      >
        <Column field="nombre" header="Formulario" sortable style={{ width: '160px' }} />
        <Column field="descripcion" header="Descripción" sortable />
        <Column
          body={enUsoTemplate}
          header="Activo"
          alignHeader="center"
          style={{ width: '80px', textAlign: 'center' }}
        />
        <Column sortable field="orientacion" header="Orientación" style={{ width: '120px' }} />
        <Column sortable field="pagina" header="Página" style={{ width: '100px' }} />
        <Column sortFunction={ordenarNumeros} field="orden" header="Orden" sortable style={{ width: '90px' }} />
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
        header={editMode ? `Modificar ${titulo.toLowerCase()}` : `Agregar ${titulo.toLowerCase()}`}
        footer={dialogFooter}
        style={{ width: '1020px' }}
        contentStyle={{ maxHeight: '88vh', overflowY: 'auto' }}
        modal
        draggable={false}
        resizable={false}
      >
        <FormProvider {...form}>
          <form className="form-grid" onSubmit={handleSave}>
            <CampoTexto name="nombre" label="Nombre" required />
            <CampoTexto name="descripcion" label="Descripción" required />
            <CampoSelect name="orientacion" label="Orientación" options={ORIENTACION_OPTIONS} placeholder={null} />
            <CampoSelect name="pagina" label="Página" options={PAGINA_OPTIONS} placeholder={null} />
            <div className="form-row-12">
              <CampoTexto name="margen_superior" label="Margen Superior" type="number" span={3} />
              <CampoTexto name="margen_inferior" label="Margen Inferior" type="number" span={3} />
              <CampoTexto name="margen_izquierdo" label="Margen Izquierdo" type="number" span={3} />
              <CampoTexto name="margen_derecho" label="Margen Derecho" type="number" span={3} />
            </div>
            <div className="form-row-12">
              <CampoTexto name="columnas" label="Columnas" type="number" span={3} />
              <CampoTexto name="filas" label="Filas" type="number" span={3} />
              <CampoTexto name="copias" label="Copias" type="number" span={3} />
              <CampoCheckbox name="etiquetas" label="Etiquetas" span={3} />
            </div>
            <CampoTexto name="propiedad" label="Propiedad" />
            <CampoTexto name="orden" label="Orden" type="number" />
            <CampoSelect name="modelo_fijo" label="Modelo" full options={modelosFijos} placeholder={null} />
          </form>
        </FormProvider>

        <div className="form-section-title">Parámetros del Formulario</div>

        {modeloFijo ? (
          <div className="tab-empty-msg">
            <i className="fa-solid fa-circle-info" />
            <span>Este formato usa un diseño fijo — no se configura con parámetros de posición.</span>
          </div>
        ) : !editMode ? (
          <div className="tab-empty-msg">
            <i className="fa-solid fa-circle-info" />
            <span>Guardá primero el formulario para agregarle parámetros.</span>
          </div>
        ) : (
          <div className="sub-tab">
            {showParamForm && (
              <div className="sub-form" ref={paramFormRef}>
                <FormProvider {...paramForm}>
                  <form className="form-grid" onSubmit={handleSaveParam}>
                    <CampoTexto name="parametro" label="Parámetro" required />
                    <CampoTexto name="descripcion" label="Descripción" />
                    <CampoTexto name="texto" label="Texto fijo" full />
                    <div className="form-row-12">
                      <CampoTexto name="x" label="X" type="number" span={3} />
                      <CampoTexto name="y" label="Y" type="number" span={3} />
                      <CampoTexto name="ancho" label="Ancho" type="number" span={3} />
                      <CampoTexto name="alto" label="Alto" type="number" span={3} />
                    </div>
                    <div className="form-row-12">
                      <CampoSelect
                        name="alignment"
                        label="Alineación"
                        span={3}
                        options={ALIGNMENT_OPTIONS}
                        placeholder={null}
                      />
                      <CampoSelect
                        name="fontFamilia"
                        label="Fuente"
                        span={3}
                        options={FONT_FAMILIA_OPTIONS}
                        placeholder={null}
                      />
                      <CampoSelect
                        name="fontPeso"
                        label="Peso"
                        span={3}
                        options={FONT_PESO_OPTIONS}
                        placeholder={null}
                      />
                      <CampoTexto name="fontTamano" label="Tamaño" type="number" span={3} />
                    </div>
                    <div className="form-row-12">
                      <CampoColor name="fontColor" label="Color de texto" span={3} />
                      <CampoColor name="borderColor" label="Color de borde" span={3} />
                      <CampoColor name="backgroundColor" label="Color de fondo" span={3} />
                      <CampoSelect
                        name="condicion"
                        label="Condición"
                        span={3}
                        options={CONDICION_OPTIONS}
                        editable
                        showClear
                        placeholder="(siempre)"
                      />
                    </div>
                    <div className="form-row-12">
                      <CampoCheckbox name="auto_height" label="Alto automático" span={3} />
                      <CampoCheckbox name="print" label="Imprimir" span={3} />
                    </div>
                  </form>
                </FormProvider>
                <div className="sub-form-actions">
                  <Button
                    label="Cancelar"
                    icon="fa-solid fa-xmark"
                    className="p-button-text"
                    onClick={closeParamForm}
                    disabled={savingParam}
                  />
                  <Button
                    label={editParamMode ? 'Guardar' : 'Agregar'}
                    icon="fa-solid fa-check"
                    onClick={handleSaveParam}
                    loading={savingParam}
                  />
                </div>
              </div>
            )}
            <div className="sub-tab-header">
              {!showParamForm && (
                <Button label="Nuevo parámetro" icon="fa-solid fa-plus" size="small" onClick={openNewParam} />
              )}
            </div>
            <div className="table-scroll-x">
              <DataTable
                value={parametros}
                loading={loadingParametros}
                emptyMessage="Este formulario no tiene parámetros"
                size="small"
                stripedRows
              >
                <Column field="parametro" header="Parámetro" style={{ width: '130px' }} />
                <Column
                  field="descripcion"
                  header="Descripción"
                  style={{ maxWidth: '160px' }}
                  className="col-ellipsis"
                />
                <Column field="texto" header="Texto" style={{ maxWidth: '200px' }} className="col-ellipsis" />
                <Column field="x" header="X" style={{ width: '65px' }} />
                <Column field="y" header="Y" style={{ width: '65px' }} />
                <Column field="ancho" header="Ancho" style={{ width: '75px' }} />
                <Column field="alto" header="Alto" style={{ width: '75px' }} />
                <Column
                  body={accionesParamTemplate}
                  header="Acciones"
                  alignHeader="center"
                  style={{ width: '70px', textAlign: 'center' }}
                />
              </DataTable>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
