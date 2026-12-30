import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Calendar } from 'primereact/calendar';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../../components/BuscadorTabla';
import BotonVolver from '../../../components/BotonVolver';
import * as api from '../../../api/liquidaciones';
import { useLiquidaciones, useInvalidarLiquidaciones } from '../../../api/liquidaciones';
import { toDate, toIsoDate } from '../../../utils/dates';
import { useEmpresa } from '../../../context/EmpresaContext';
import './liquidaciones.css';
import { useNotificar } from '../../../context/NotificacionesContext';
import { ordenarPorFecha } from '../../../utils/ordenarPorFecha';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../../utils/esquemas';
import { CampoFecha, CampoSelect, CampoTexto } from '../../../components/form/Campos';
import { olvidarPantalla, useRecordado } from '../../../utils/useRecordado';
import { contarFiltradas } from '../../../utils/contarFiltradas';
import { ordenarNumeros } from '../../../utils/ordenarNumeros';

// El período es un nombre ("Agosto 2026", "2do SAC 2019"): por texto queda alfabético.
const ordenarPeriodos = ordenarPorFecha('fecha');

const TIPO_OPTIONS = [
  'MENSUAL',
  'QUINCENA_1',
  'QUINCENA_2',
  'AGUINALDO',
  'VACACIONES',
  'RENUNCIA',
  'DESPIDO',
  'OTROS',
].map(v => ({ label: v.replaceAll('_', ' '), value: v }));

const ESTADO_OPTIONS = [
  { label: 'Abierta', value: 'ABIERTA' },
  { label: 'Cerrada', value: 'CERRADA' },
  { label: 'Activa', value: 'ACTIVA' },
];

const CONCEPTO_PREDEF_OPTIONS = [
  'TODO',
  'GRUPAL',
  'INDIVIDUAL',
  'GENERAL',
  'GRUPAL_INDIVIDUAL',
  'GRUPAL_GENERAL',
  'INDIVIDUAL_GENERAL',
].map(v => ({ label: v.replaceAll('_', ' + '), value: v }));

function periodoToDate(periodo) {
  const [mm, aaaa] = (periodo || '').split('/');
  if (!mm || !aaaa) return null;
  return new Date(Number(aaaa), Number(mm) - 1, 1);
}

function dateToPeriodo(date) {
  if (!date) return '';
  const pad = n => String(n).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function mesAnteriorPeriodo() {
  const hoy = new Date();
  return dateToPeriodo(new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1));
}

const EMPTY_FORM = {
  periodo: '',
  tipo: 'MENSUAL',
  estado: 'ABIERTA',
  fecha: null,
  fecha_desde: null,
  fecha_hasta: null,
  descripcion: '',
  concepto_predef: 'TODO',
  fecha_pago: null,
  lugar_pago: '',
  fecha_deposito: null,
  periodo_deposito: '',
  banco_deposito: '',
  orden: '',
};

const SIN_REGISTROS = [];

const esquemaForm = z.looseObject({
  periodo: requerido('El período es requerido'),
});

const CAMPOS_BUSQUEDA = ['periodo', 'descripcion'];

export default function LiquidacionesPage() {
  const navigate = useNavigate();
  const { empresa, recordados } = useEmpresa();
  const { data: liquidaciones = SIN_REGISTROS, isLoading: loading } = useLiquidaciones(empresa?.id, {
    errorMessage: 'No se pudieron cargar las liquidaciones',
  });
  const invalidar = useInvalidarLiquidaciones();
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const valores = useWatch({ control: form.control });
  const [saving, setSaving] = useState(false);
  const toast = useNotificar();

  function verRecibos(periodo) {
    const url = `/sueldos/liquidaciones/recibos?periodo=${encodeURIComponent(periodo)}`;
    olvidarPantalla(recordados, url);
    navigate(url);
  }

  function openNew() {
    form.reset({ ...EMPTY_FORM, periodo: mesAnteriorPeriodo() });
    setEditMode(false);
    setDialogVisible(true);
  }

  function openEdit(row) {
    form.reset({
      periodo: row.periodo,
      tipo: row.tipo ?? 'MENSUAL',
      estado: row.estado ?? 'ABIERTA',
      fecha: toDate(row.fecha),
      fecha_desde: toDate(row.fecha_desde),
      fecha_hasta: toDate(row.fecha_hasta),
      descripcion: row.descripcion ?? '',
      concepto_predef: row.concepto_predef ?? 'TODO',
      fecha_pago: toDate(row.fecha_pago),
      lugar_pago: row.lugar_pago ?? '',
      fecha_deposito: toDate(row.fecha_deposito),
      periodo_deposito: row.periodo_deposito ?? '',
      banco_deposito: row.banco_deposito ?? '',
      orden: row.orden ?? '',
    });
    setEditMode(true);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const payload = { ...valores };
      delete payload.periodo;
      payload.fecha = toIsoDate(valores.fecha);
      payload.fecha_desde = toIsoDate(valores.fecha_desde);
      payload.fecha_hasta = toIsoDate(valores.fecha_hasta);
      payload.fecha_pago = toIsoDate(valores.fecha_pago);
      payload.fecha_deposito = toIsoDate(valores.fecha_deposito);

      if (editMode) {
        await api.updateLiquidacion(valores.periodo, empresa?.id, payload);
      } else {
        await api.createLiquidacion({ periodo: valores.periodo, empresa: empresa?.id, ...payload });
      }
      toast.current.show({
        severity: 'success',
        summary: 'OK',
        detail: editMode ? 'Liquidación actualizada' : 'Liquidación creada',
      });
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
      message: `¿Está seguro de eliminar la liquidación "${row.periodo}"? Se eliminarán también todos los recibos de esta empresa en ese período.`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteLiquidacion(row.periodo, empresa?.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Liquidación eliminada' });
          invalidar(empresa.id);
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

  const fechaTemplate = field => row => (row[field] ? new Date(row[field]).toLocaleDateString('es-AR') : '—');

  const estadoTemplate = row => {
    const cls = row.estado ? `estado-badge estado-badge--${row.estado.toLowerCase()}` : 'estado-badge';
    return <span className={cls}>{row.estado ?? '—'}</span>;
  };

  const accionesTemplate = row => (
    <div className="acciones-col">
      <Button
        icon="fa-solid fa-list"
        className="p-button-text p-button-sm"
        tooltip="Ver recibos"
        tooltipOptions={{ position: 'top' }}
        onClick={() => verRecibos(row.periodo)}
      />
      <Button
        icon="fa-solid fa-bolt"
        className="p-button-text p-button-sm"
        tooltip="Generar recibos automáticos"
        tooltipOptions={{ position: 'top' }}
        onClick={() =>
          navigate(`/sueldos/liquidaciones/recibos-automaticos?periodo=${encodeURIComponent(row.periodo)}`)
        }
      />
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
      <Button label="Nueva liquidación" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = liquidaciones.length > 10;
  const totalRegistros = (
    <span className="total-registros">
      Total: {contarFiltradas(liquidaciones, globalFilter, CAMPOS_BUSQUEDA)} registros
    </span>
  );
  const tableFooter =
    !hasPaginator && liquidaciones.length > 0 ? <div className="table-footer-right">{totalRegistros}</div> : null;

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
      <div className="page-liquidaciones">
        <div className="page-header-row">
          <BotonVolver />
          <h2 className="page-title">
            <i className="fa-solid fa-calculator" /> Liquidaciones
          </h2>
        </div>

        <DataTable
          value={liquidaciones}
          loading={loading}
          paginator={hasPaginator}
          rows={15}
          rowsPerPageOptions={[15, 25, 50, 100]}
          paginatorRight={totalRegistros}
          footer={tableFooter}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          emptyMessage="No hay liquidaciones registradas"
          size="small"
          stripedRows
          removableSort
          sortField="fecha"
          sortOrder={-1}
        >
          <Column field="periodo" header="Período" sortable sortFunction={ordenarPeriodos} style={{ width: '150px' }} />
          <Column field="descripcion" header="Descripción" sortable />
          <Column body={fechaTemplate('fecha')} header="Fecha" sortField="fecha" sortable style={{ width: '100px' }} />
          <Column
            body={fechaTemplate('fecha_desde')}
            header="Fecha Desde"
            sortField="fecha_desde"
            sortable
            style={{ width: '110px' }}
          />
          <Column
            body={fechaTemplate('fecha_hasta')}
            header="Fecha Hasta"
            sortField="fecha_hasta"
            sortable
            style={{ width: '110px' }}
          />
          <Column body={estadoTemplate} header="Estado" sortField="estado" sortable style={{ width: '110px' }} />
          <Column sortFunction={ordenarNumeros} field="orden" header="Orden" sortable style={{ width: '80px' }} />
          <Column
            body={accionesTemplate}
            header="Acciones"
            alignHeader="center"
            style={{ width: '160px', textAlign: 'center' }}
          />
        </DataTable>

        <Dialog
          visible={dialogVisible}
          onHide={() => setDialogVisible(false)}
          header={editMode ? 'Modificar liquidación' : 'Nueva liquidación'}
          footer={dialogFooter}
          style={{ width: '750px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <div className="form-grid">
            <div className="form-row-12">
              <div className="form-field col-span-4!">
                <label>
                  Período <span className="required">*</span>
                </label>
                <Calendar
                  value={periodoToDate(valores.periodo)}
                  onChange={e => form.setValue('periodo', dateToPeriodo(e.value))}
                  view="month"
                  dateFormat="mm/yy"
                  disabled={editMode}
                  placeholder="08/2026"
                  showIcon
                />
              </div>
              <CampoSelect name="tipo" label="Tipo" span={4} options={TIPO_OPTIONS} showClear placeholder={null} />
              <CampoSelect
                name="estado"
                label="Estado"
                span={4}
                options={ESTADO_OPTIONS}
                showClear
                placeholder={null}
              />
            </div>
            <CampoTexto name="descripcion" label="Descripción" full />
            <CampoFecha name="fecha" label="Fecha" dateFormat="dd/mm/yy" showIcon showButtonBar={false} />
            <CampoFecha name="fecha_desde" label="Fecha Desde" dateFormat="dd/mm/yy" showIcon showButtonBar={false} />
            <CampoFecha name="fecha_hasta" label="Fecha Hasta" dateFormat="dd/mm/yy" showIcon showButtonBar={false} />
            <CampoFecha name="fecha_pago" label="Fecha de Pago" dateFormat="dd/mm/yy" showIcon showButtonBar={false} />
            <CampoTexto name="lugar_pago" label="Lugar de Pago" full />
            <CampoSelect
              name="concepto_predef"
              label="Conceptos"
              options={CONCEPTO_PREDEF_OPTIONS}
              showClear
              placeholder={null}
            />
            <CampoTexto name="orden" label="Orden" type="number" />
            <CampoFecha
              name="fecha_deposito"
              label="Último Depósito"
              dateFormat="dd/mm/yy"
              showIcon
              showButtonBar={false}
            />
            <CampoTexto name="periodo_deposito" label="Período Depósito" />
            <CampoTexto name="banco_deposito" label="Banco" full />
          </div>
        </Dialog>
      </div>
    </FormProvider>
  );
}
