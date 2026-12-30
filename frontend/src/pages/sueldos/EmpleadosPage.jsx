import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import { TabView, TabPanel } from 'primereact/tabview';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { requerido } from '../../utils/esquemas';
import { CampoCheckbox, CampoFecha, CampoSelect, CampoTextarea, CampoTexto } from '../../components/form/Campos';
import { useEmpresa } from '../../context/EmpresaContext';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/empleados';
import {
  useCategoriasEmpleado,
  useConveniosEmpleado,
  useEmpleados,
  useEliminarEmpleado,
  useInvalidarEmpleados,
} from '../../api/empleados';
import { toDate, toIsoDate } from '../../utils/dates';
import FamiliaresTab from './FamiliaresTab';
import NovedadesTab from './NovedadesTab';
import HistorialTab from './HistorialTab';
import ConceptosTab from './ConceptosTab';
import BotonVolver from '../../components/BotonVolver';
import './EmpleadosPage.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { useRecordado } from '../../utils/useRecordado';
import { contarFiltradas } from '../../utils/contarFiltradas';

const SIN_EMPLEADOS = [];
const SIN_DATOS = [];

const ESTADO_OPTIONS = [
  { label: 'Activo', value: 'activo' },
  { label: 'Inactivo', value: 'inactivo' },
  { label: 'Suspendido', value: 'suspendido' },
  { label: 'Licencia', value: 'licencia' },
];

const SEXO_OPTIONS = [
  { label: 'Masculino', value: 'M' },
  { label: 'Femenino', value: 'F' },
  { label: 'Otro', value: 'X' },
];

const ESTADO_CIVIL_OPTIONS = ['SOLTERO', 'CASADO', 'CONCUBINATO', 'DIVORCIADO', 'SEPARADO', 'VIUDO'].map(v => ({
  label: v.charAt(0) + v.slice(1).toLowerCase(),
  value: v,
}));

const JORNADA_OPTIONS = [
  { label: 'Completa', value: 'COMPLETA' },
  { label: 'Media', value: 'MEDIA' },
  { label: 'Reducida', value: 'REDUCIDA' },
];

const LIQUIDACION_OPTIONS = [
  { label: 'Mensual', value: 'MENSUAL' },
  { label: 'Jornal', value: 'JORNAL' },
];

const EMPTY_FORM = {
  legajo: '',
  apellido: '',
  nombre: '',
  cuil: '',
  grupo: '',
  estado: null,
  tarea: '',
  fecha_ingreso: null,
  fecha_egreso: null,
  fecha_antiguedad: null,
  antiguedad: '',
  sexo: null,
  fecha_nacimiento: null,
  nacionalidad: '',
  estado_civil: null,
  tipo_documento: '',
  numero_documento: '',
  direccion: '',
  localidad: '',
  provincia: '',
  cpa: '',
  telefono: '',
  email: '',
  orden: '',
  convenio: null,
  categoria: null,
  sueldo: '',
  adicional: '',
  auxiliar: '',
  dias: '',
  horas: '',
  porcentaje: '',
  jornada: null,
  proporcional: false,
  liquidacion: null,
  moneda: '',
  vacaciones: '',
  obra_social: '',
  sindicato: '',
  proyecto: '',
  empresa: '',
  lugar_trabajo: '',
  banco: '',
  cuenta: '',
  cbu: '',
  grupo_de_conceptos: '',
  observaciones: '',
  situacion: '',
  condicion: '',
  actividad: '',
  modalidad: '',
  incapacidad: '',
  codigo_zona: '',
  situacion_revista_1: '',
  dia_inicio_1: '',
  situacion_revista_2: '',
  dia_inicio_2: '',
  situacion_revista_3: '',
  dia_inicio_3: '',
};

const LSD_FIELDS = [
  'situacion',
  'condicion',
  'actividad',
  'modalidad',
  'incapacidad',
  'codigo_zona',
  'situacion_revista_1',
  'dia_inicio_1',
  'situacion_revista_2',
  'dia_inicio_2',
  'situacion_revista_3',
  'dia_inicio_3',
];

const esquemaEmpleado = z.looseObject({
  legajo: requerido('El legajo es requerido'),
  apellido: requerido('El apellido es requerido'),
});

const CAMPOS_BUSQUEDA = ['legajo', 'apellido', 'nombre', 'cuil', 'convenio', 'categoria_desc'];

export default function EmpleadosPage() {
  const { empresa } = useEmpresa();
  const [searchParams] = useSearchParams();
  const mostrarInactivos = searchParams.get('estado') === 'inactivo';
  const { data: empleados = SIN_EMPLEADOS, isLoading } = useEmpleados(
    empresa?.id,
    mostrarInactivos ? 'inactivo' : 'activo',
  );
  const eliminar = useEliminarEmpleado(empresa?.id);
  const invalidarEmpleados = useInvalidarEmpleados();
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaEmpleado), defaultValues: EMPTY_FORM });
  const [empleadoId, grupoDeConceptos, convenio] = useWatch({
    control: form.control,
    name: ['id', 'grupo_de_conceptos', 'convenio'],
  });
  const { data: convenios = SIN_DATOS } = useConveniosEmpleado();
  const { data: categorias = SIN_DATOS } = useCategoriasEmpleado();
  const convenioOptions = useMemo(
    () => convenios.map(c => ({ label: c.descripcion ? `${c.id} - ${c.descripcion}` : c.id, value: c.id })),
    [convenios],
  );
  // El código de la categoría se repite entre convenios: solo valen las del elegido.
  const categoriaOptions = useMemo(
    () => categorias.filter(c => c.convenio === convenio).map(c => ({ label: c.descripcion, value: c.id })),
    [categorias, convenio],
  );
  const [saving, setSaving] = useState(false);
  const [loadingForm, setLoadingForm] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const toast = useNotificar();

  function openNew() {
    form.reset({ ...EMPTY_FORM, empresa: empresa?.id ?? '' });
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
      const [empRes, lsdRes] = await Promise.all([api.getEmpleado(row.id), api.getEmpleadoLsd(row.id)]);
      const emp = empRes.data.resultado;
      const lsd = lsdRes.data.resultado ?? {};
      form.reset({
        id: emp.id ?? '',
        legajo: emp.legajo ?? '',
        apellido: emp.apellido ?? '',
        nombre: emp.nombre ?? '',
        cuil: emp.cuil ?? '',
        grupo: emp.grupo ?? '',
        estado: emp.estado ?? null,
        tarea: emp.tarea ?? '',
        fecha_ingreso: toDate(emp.fecha_ingreso),
        fecha_egreso: toDate(emp.fecha_egreso),
        fecha_antiguedad: toDate(emp.fecha_antiguedad),
        antiguedad: emp.antiguedad ?? '',
        sexo: emp.sexo ?? null,
        fecha_nacimiento: toDate(emp.fecha_nacimiento),
        nacionalidad: emp.nacionalidad ?? '',
        estado_civil: emp.estado_civil ?? null,
        tipo_documento: emp.tipo_documento ?? '',
        numero_documento: emp.numero_documento ?? '',
        direccion: emp.direccion ?? '',
        localidad: emp.localidad ?? '',
        provincia: emp.provincia ?? '',
        cpa: emp.cpa ?? '',
        telefono: emp.telefono ?? '',
        email: emp.email ?? '',
        orden: emp.orden ?? '',
        convenio: emp.convenio ?? null,
        categoria: emp.categoria ?? null,
        sueldo: emp.sueldo ?? '',
        adicional: emp.adicional ?? '',
        auxiliar: emp.auxiliar ?? '',
        dias: emp.dias ?? '',
        horas: emp.horas ?? '',
        porcentaje: emp.porcentaje ?? '',
        jornada: emp.jornada ?? null,
        proporcional: emp.proporcional ?? false,
        liquidacion: emp.liquidacion ?? null,
        moneda: emp.moneda ?? '',
        vacaciones: emp.vacaciones ?? '',
        obra_social: emp.obra_social ?? '',
        sindicato: emp.sindicato ?? '',
        proyecto: emp.proyecto ?? '',
        empresa: emp.empresa ?? '',
        lugar_trabajo: emp.lugar_trabajo ?? '',
        banco: emp.banco ?? '',
        cuenta: emp.cuenta ?? '',
        cbu: emp.cbu ?? '',
        grupo_de_conceptos: emp.grupo_de_conceptos ?? '',
        observaciones: emp.observaciones ?? '',
        situacion: lsd.situacion ?? '',
        condicion: lsd.condicion ?? '',
        actividad: lsd.actividad ?? '',
        modalidad: lsd.modalidad ?? '',
        incapacidad: lsd.incapacidad ?? '',
        codigo_zona: lsd.codigo_zona ?? '',
        situacion_revista_1: lsd.situacion_revista_1 ?? '',
        dia_inicio_1: lsd.dia_inicio_1 ?? '',
        situacion_revista_2: lsd.situacion_revista_2 ?? '',
        dia_inicio_2: lsd.dia_inicio_2 ?? '',
        situacion_revista_3: lsd.situacion_revista_3 ?? '',
        dia_inicio_3: lsd.dia_inicio_3 ?? '',
      });
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el empleado' });
      setDialogVisible(false);
    } finally {
      setLoadingForm(false);
    }
  }

  // Legajo y apellido están en la primera pestaña: si fallan desde otra, se vuelve ahí.
  function handleInvalido() {
    setActiveTab(0);
    toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Revisá los datos marcados' });
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const payload = { ...valores };
      delete payload.id;
      LSD_FIELDS.forEach(f => delete payload[f]);
      payload.fecha_ingreso = toIsoDate(valores.fecha_ingreso);
      payload.fecha_egreso = toIsoDate(valores.fecha_egreso);
      payload.fecha_antiguedad = toIsoDate(valores.fecha_antiguedad);
      payload.fecha_nacimiento = toIsoDate(valores.fecha_nacimiento);

      let id = valores.id;
      if (editMode) {
        await api.updateEmpleado(valores.id, payload);
      } else {
        const res = await api.createEmpleado(payload);
        id = res.data.data.id;
      }

      const lsdPayload = {};
      LSD_FIELDS.forEach(f => {
        lsdPayload[f] = valores[f] === '' ? null : valores[f];
      });
      await api.updateEmpleadoLsd(id, lsdPayload);

      toast.current.show({
        severity: 'success',
        summary: 'OK',
        detail: editMode ? 'Empleado actualizado' : 'Empleado creado',
      });
      setDialogVisible(false);
      invalidarEmpleados(empresa.id);
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, handleInvalido);

  function handleDelete(emp) {
    confirmDialog({
      message: `¿Está seguro de eliminar a "${emp.apellido}, ${emp.nombre}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: () =>
        eliminar.mutate(emp.id, {
          onSuccess: () => toast.current.show({ severity: 'success', summary: 'OK', detail: 'Empleado eliminado' }),
          onError: () =>
            toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar el empleado' }),
        }),
    });
  }

  function nombreTemplate(row) {
    return `${row.apellido ?? ''}${row.apellido && row.nombre ? ', ' : ''}${row.nombre ?? ''}`;
  }

  function fechaTemplate(row) {
    if (!row.fecha_ingreso) return '—';
    return new Date(row.fecha_ingreso).toLocaleDateString('es-AR');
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
      {!mostrarInactivos && <Button label="Agregar empleado" icon="fa-solid fa-plus" size="small" onClick={openNew} />}
    </div>
  );

  const hasPaginator = empleados.length > 10;
  const totalRegistros = (
    <span className="total-registros">
      Total: {contarFiltradas(empleados, globalFilter, CAMPOS_BUSQUEDA)} registros
    </span>
  );
  const tableFooter =
    !hasPaginator && empleados.length > 0 ? <div className="table-footer-right">{totalRegistros}</div> : null;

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
    <div className="page-empleados">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className={mostrarInactivos ? 'fa-solid fa-user-slash' : 'fa-solid fa-user'} />
          {mostrarInactivos ? 'Empleados inactivos' : 'Empleados activos'}
        </h2>
      </div>

      <DataTable
        value={empleados}
        loading={isLoading}
        paginator={hasPaginator}
        rows={10}
        rowsPerPageOptions={[10, 25, 50, 100]}
        paginatorRight={totalRegistros}
        globalFilter={globalFilter}
        globalFilterFields={CAMPOS_BUSQUEDA}
        header={tableHeader}
        footer={tableFooter}
        emptyMessage={mostrarInactivos ? 'No hay empleados inactivos' : 'No hay empleados registrados'}
        size="small"
        stripedRows
        removableSort
      >
        <Column field="legajo" header="Legajo" sortable style={{ width: '80px' }} />
        <Column body={nombreTemplate} header="Apellido y Nombre" sortField="apellido" sortable />
        <Column field="cuil" header="CUIL" sortable style={{ width: '140px' }} />
        <Column body={fechaTemplate} header="Ingreso" sortField="fecha_ingreso" sortable style={{ width: '100px' }} />
        <Column field="convenio" header="Convenio" sortable style={{ width: '130px' }} />
        <Column field="categoria_desc" header="Categoría" sortable style={{ width: '160px' }} />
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
        header={editMode ? 'Modificar empleado' : 'Agregar empleado'}
        footer={dialogFooter}
        style={{ width: '900px' }}
        contentStyle={{ maxHeight: '78vh', overflowY: 'auto' }}
        onShow={() => document.querySelector('.p-dialog-content')?.scrollTo(0, 0)}
        modal
        draggable={false}
        resizable={false}
      >
        <FormProvider {...form}>
          <TabView activeIndex={activeTab} onTabChange={e => setActiveTab(e.index)} className="empleado-tabs">
            <TabPanel header="Empleado">
              <div className="form-grid">
                <CampoTexto name="legajo" label="Legajo" required />
                <CampoTexto name="apellido" label="Apellido" required />
                <CampoTexto name="nombre" label="Nombre" />
                <CampoTexto name="cuil" label="C.U.I.L." placeholder="20-00000000-0" />
                <CampoTexto name="grupo" label="Grupo" />
                <CampoSelect
                  name="estado"
                  label="Estado"
                  options={ESTADO_OPTIONS}
                  placeholder="Seleccionar"
                  showClear
                />
                <CampoTexto name="tarea" label="Tarea" full />
                <CampoFecha name="fecha_ingreso" label="Fecha de Ingreso" showButtonBar={false} />
                <CampoFecha name="fecha_egreso" label="Fecha de Egreso" showButtonBar={false} />
                <CampoFecha name="fecha_antiguedad" label="Fecha de Antigüedad" showButtonBar={false} />
                <CampoTexto name="antiguedad" label="Antigüedad" type="number" />
                <CampoFecha name="fecha_nacimiento" label="Fecha de Nacimiento" showButtonBar={false} />
                <CampoTexto name="nacionalidad" label="Nacionalidad" />
                <CampoSelect name="sexo" label="Sexo" options={SEXO_OPTIONS} placeholder="Seleccionar" showClear />
                <CampoSelect
                  name="estado_civil"
                  label="Estado Civil"
                  options={ESTADO_CIVIL_OPTIONS}
                  placeholder="Seleccionar"
                  showClear
                />
                <CampoTexto name="tipo_documento" label="Tipo Documento" placeholder="DNI" />
                <CampoTexto name="numero_documento" label="Número Documento" />
                <CampoTexto name="direccion" label="Dirección" full />
                <CampoTexto name="provincia" label="Provincia" />
                <CampoTexto name="localidad" label="Localidad" />
                <CampoTexto name="cpa" label="Código Postal" />
                <CampoTexto name="telefono" label="Teléfono" />
                <div className="form-row-12">
                  <CampoTexto name="email" label="e-mail" span={8} />
                  <CampoTexto name="orden" label="Orden" type="number" span={4} />
                </div>
              </div>
            </TabPanel>

            <TabPanel header="Convenio">
              <div className="form-section-title">Salario</div>
              <div className="form-grid">
                <CampoSelect
                  name="convenio"
                  label="Convenio"
                  options={convenioOptions}
                  placeholder="Seleccionar"
                  filter
                  showClear
                  alCambiar={() => form.setValue('categoria', null, { shouldDirty: true })}
                />
                <CampoSelect
                  name="categoria"
                  label="Categoría"
                  options={categoriaOptions}
                  placeholder={convenio ? 'Seleccionar' : 'Elegí primero un convenio'}
                  emptyMessage="El convenio no tiene categorías"
                  disabled={!convenio}
                  filter
                  showClear
                />
                <CampoSelect
                  name="jornada"
                  label="Jornada"
                  options={JORNADA_OPTIONS}
                  placeholder="Seleccionar"
                  showClear
                />
                <CampoTexto name="horas" label="Horas" type="number" />
                <CampoTexto name="porcentaje" label="Porcentaje" type="number" />
                <CampoSelect
                  name="liquidacion"
                  label="Liquidación"
                  options={LIQUIDACION_OPTIONS}
                  placeholder="Seleccionar"
                  showClear
                />
                <CampoTexto name="dias" label="Días" type="number" />
                <CampoTexto name="vacaciones" label="Vacaciones" type="number" />
                <CampoTexto name="sueldo" label="Sueldo Pactado" type="number" />
                <CampoTexto name="moneda" label="Moneda" />
                <div className="form-row-12">
                  <CampoTexto name="adicional" label="Adicional" type="number" span={5} />
                  <CampoTexto name="auxiliar" label="Auxiliar" type="number" span={5} />
                  <CampoCheckbox name="proporcional" label="Proporcional" span={2} />
                </div>
              </div>

              <div className="form-section-title">Otros Datos</div>
              <div className="form-grid">
                <CampoTexto name="obra_social" label="Obra Social" />
                <CampoTexto name="sindicato" label="Sindicato" />
                <CampoTexto name="proyecto" label="Proyecto" />
                <CampoTexto name="grupo_de_conceptos" label="Grupo de Conceptos" />
                <CampoTexto name="lugar_trabajo" label="Lugar de Trabajo" full />
                <CampoTexto name="banco" label="Banco" />
                <CampoTexto name="cuenta" label="Cuenta Bancaria" />
                <CampoTexto name="cbu" label="CBU" full />
              </div>
            </TabPanel>

            <TabPanel header="Conceptos">
              <ConceptosTab
                empleadoId={editMode ? empleadoId : null}
                empresa={empresa?.id}
                grupoDeConceptos={grupoDeConceptos}
                toast={toast}
              />
            </TabPanel>

            <TabPanel header="LSD">
              <div className="form-grid">
                <CampoTexto name="situacion" label="Situación" />
                <CampoTexto name="condicion" label="Condición" />
                <CampoTexto name="actividad" label="Actividad" />
                <CampoTexto name="modalidad" label="Modalidad" />
                <CampoTexto name="incapacidad" label="Incapacidad" />
                <CampoTexto name="codigo_zona" label="Código de Zona" />
                <CampoTexto name="situacion_revista_1" label="Situación de Revista 1" />
                <CampoTexto name="dia_inicio_1" label="Día Inicio 1" type="number" />
                <CampoTexto name="situacion_revista_2" label="Situación de Revista 2" />
                <CampoTexto name="dia_inicio_2" label="Día Inicio 2" type="number" />
                <CampoTexto name="situacion_revista_3" label="Situación de Revista 3" />
                <CampoTexto name="dia_inicio_3" label="Día Inicio 3" type="number" />
              </div>
            </TabPanel>

            <TabPanel header="Familiares">
              <FamiliaresTab empleadoId={editMode ? empleadoId : null} toast={toast} />
            </TabPanel>

            <TabPanel header="Novedades">
              <NovedadesTab empleadoId={editMode ? empleadoId : null} toast={toast} />
            </TabPanel>

            <TabPanel header="Historial">
              <HistorialTab empleadoId={editMode ? empleadoId : null} toast={toast} />
            </TabPanel>

            <TabPanel header="Observaciones">
              <div className="form-grid">
                <CampoTextarea name="observaciones" full rows={12} autoResize={false} />
              </div>
            </TabPanel>
          </TabView>
        </FormProvider>
      </Dialog>
    </div>
  );
}
