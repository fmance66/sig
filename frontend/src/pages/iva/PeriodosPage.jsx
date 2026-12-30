import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/ivaPeriodos';
import { usePeriodosIva, useInvalidarPeriodosIva } from '../../api/ivaPeriodos';
import { useEmpresa } from '../../context/EmpresaContext';
import { toDate, toIsoDate } from '../../utils/dates';
import BotonVolver from '../../components/BotonVolver';
import './iva.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoFecha, CampoNumero, CampoSelect, CampoTexto } from '../../components/form/Campos';
import { useRecordado } from '../../utils/useRecordado';
import { contarFiltradas } from '../../utils/contarFiltradas';

const ESTADO_OPTIONS = [
  { label: 'Abierta', value: 'ABIERTA' },
  { label: 'Cerrada', value: 'CERRADA' },
  { label: 'Activa', value: 'ACTIVA' },
];
const MODULO_OPTIONS = [
  { label: 'Compra', value: 'COMPRA' },
  { label: 'Venta', value: 'VENTA' },
];

const EMPTY_FORM = {
  periodo: '',
  fecha_desde: null,
  fecha_hasta: null,
  prorrateo: null,
  estado: 'ABIERTA',
  modulo_activo: 'COMPRA',
};

const SIN_REGISTROS = [];

const esquemaForm = z.looseObject({
  periodo: requerido('El período es requerido'),
});

const CAMPOS_BUSQUEDA = ['periodo'];

const ordenarPorPeriodo = ({ data, order }) => [...data].sort((a, b) => order * api.compararPeriodos(a, b));

export default function PeriodosPage() {
  const { empresa } = useEmpresa();
  const { data: periodos = SIN_REGISTROS, isLoading: loading } = usePeriodosIva(empresa?.id, {
    errorMessage: 'No se pudo cargar el listado de períodos',
  });
  const invalidar = useInvalidarPeriodosIva();
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [procesando, setProcesando] = useState(null); // periodo en curso (contabilizar/recalcular)
  const [resultado, setResultado] = useState(null); // { titulo, data } del último Contabilizar/Recalcular
  const toast = useNotificar();

  function openNew() {
    form.reset(EMPTY_FORM);
    setEditMode(false);
    setDialogVisible(true);
  }

  function openEdit(row) {
    form.reset({
      periodo: row.periodo,
      fecha_desde: toDate(row.fecha_desde),
      fecha_hasta: toDate(row.fecha_hasta),
      prorrateo: row.prorrateo ?? null,
      estado: row.estado ?? 'ABIERTA',
      modulo_activo: row.modulo_activo ?? 'COMPRA',
    });
    setEditMode(true);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(async valores => {
    if (!valores.fecha_desde || !valores.fecha_hasta) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Las fechas desde/hasta son requeridas' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        fecha_desde: toIsoDate(valores.fecha_desde),
        fecha_hasta: toIsoDate(valores.fecha_hasta),
        prorrateo: valores.prorrateo,
        estado: valores.estado,
        modulo_activo: valores.modulo_activo,
      };
      if (editMode) {
        await api.updatePeriodo(valores.periodo, empresa.id, payload);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Período actualizado' });
      } else {
        await api.createPeriodo({ periodo: valores.periodo, empresa: empresa.id, ...payload });
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Período creado' });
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
      message: `¿Está seguro de eliminar el período "${row.periodo}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deletePeriodo(row.periodo, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Período eliminado' });
          invalidar(empresa.id);
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

  async function handleContabilizar(row) {
    setProcesando(row.periodo);
    try {
      const res = await api.contabilizarPeriodo(row.periodo, empresa.id);
      setResultado({ titulo: 'Contabilizar asientos', periodo: row.periodo, data: res.data.resultado });
    } catch (err) {
      toast.current.show({
        severity: 'error',
        summary: 'Error',
        detail: err.response?.data?.mensaje || 'No se pudo contabilizar el período',
      });
    } finally {
      setProcesando(null);
    }
  }

  function handleRecalcular(row) {
    confirmDialog({
      message: `¿Recalcular los asientos del período "${row.periodo}"? Se van a borrar y regenerar los asientos ya contabilizados.`,
      header: 'Confirmar recálculo',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Recalcular',
      rejectLabel: 'Cancelar',
      accept: async () => {
        setProcesando(row.periodo);
        try {
          const res = await api.recalcularPeriodo(row.periodo, empresa.id);
          setResultado({ titulo: 'Recalcular comprobantes', periodo: row.periodo, data: res.data.resultado });
        } catch (err) {
          toast.current.show({
            severity: 'error',
            summary: 'Error',
            detail: err.response?.data?.mensaje || 'No se pudo recalcular el período',
          });
        } finally {
          setProcesando(null);
        }
      },
    });
  }

  const estadoTemplate = row => {
    const icon = row.estado === 'CERRADA' ? 'fa-lock' : 'fa-lock-open';
    return (
      <span>
        <i className={`fa-solid ${icon} mr-[0.4rem]`} />
        {row.estado}
      </span>
    );
  };

  const fechaTemplate = (row, field) => (row[field] ? new Date(row[field]).toLocaleDateString('es-AR') : '—');

  const accionesTemplate = row => {
    const enCurso = procesando === row.periodo;
    return (
      <div className="acciones-col">
        <Button
          icon="fa-solid fa-file-invoice-dollar"
          className="p-button-text p-button-sm"
          tooltip="Contabilizar asientos"
          tooltipOptions={{ position: 'top' }}
          loading={enCurso}
          disabled={procesando && !enCurso}
          onClick={() => handleContabilizar(row)}
        />
        <Button
          icon="fa-solid fa-arrows-rotate"
          className="p-button-text p-button-sm"
          tooltip="Recalcular comprobantes"
          tooltipOptions={{ position: 'top' }}
          loading={enCurso}
          disabled={procesando && !enCurso}
          onClick={() => handleRecalcular(row)}
        />
        <Button
          icon="fa-solid fa-pen"
          className="p-button-text p-button-sm"
          tooltip="Modificar"
          tooltipOptions={{ position: 'top' }}
          disabled={!!procesando}
          onClick={() => openEdit(row)}
        />
        <Button
          icon="fa-solid fa-trash"
          className="p-button-text p-button-sm p-button-danger"
          tooltip="Eliminar"
          tooltipOptions={{ position: 'top' }}
          disabled={!!procesando}
          onClick={() => handleDelete(row)}
        />
      </div>
    );
  };

  const tableHeader = (
    <div className="table-toolbar my-2">
      <BuscadorTabla value={globalFilter} onChange={setGlobalFilter} />
      <Button label="Agregar período" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = periodos.length > 10;
  const totalRegistros = (
    <span className="total-registros">Total: {contarFiltradas(periodos, globalFilter, CAMPOS_BUSQUEDA)} registros</span>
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
            <i className="fa-solid fa-calendar-days" /> Períodos
          </h2>
        </div>

        <DataTable
          value={periodos}
          loading={loading}
          paginator={hasPaginator}
          rows={10}
          rowsPerPageOptions={[10, 15, 25, 50]}
          paginatorRight={totalRegistros}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          emptyMessage="No hay períodos registrados"
          size="small"
          stripedRows
          removableSort
        >
          <Column
            field="periodo"
            header="Período"
            sortable
            sortFunction={ordenarPorPeriodo}
            style={{ width: '120px' }}
          />
          <Column
            field="fecha_desde"
            body={row => fechaTemplate(row, 'fecha_desde')}
            header="Fecha Desde"
            sortable
            style={{ width: '120px' }}
          />
          <Column
            field="fecha_hasta"
            body={row => fechaTemplate(row, 'fecha_hasta')}
            header="Fecha Hasta"
            sortable
            style={{ width: '120px' }}
          />
          <Column field="modulo_activo" header="Módulo Activo" sortable style={{ width: '130px' }} />
          <Column field="estado" body={estadoTemplate} header="Estado" sortable style={{ width: '130px' }} />
          <Column
            body={accionesTemplate}
            header="Acciones"
            alignHeader="center"
            style={{ width: '170px', textAlign: 'center' }}
          />
        </DataTable>

        <Dialog
          visible={dialogVisible}
          onHide={() => setDialogVisible(false)}
          header={editMode ? 'Modificar período' : 'Agregar período'}
          footer={dialogFooter}
          style={{ width: '650px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <div className="form-grid">
            {!editMode && <CampoTexto name="periodo" label="Período" required placeholder="AAAAMM" />}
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
            <CampoSelect name="modulo_activo" label="Módulo Activo" options={MODULO_OPTIONS} placeholder={null} />
            <CampoSelect name="estado" label="Estado" options={ESTADO_OPTIONS} placeholder={null} />
            <CampoNumero name="prorrateo" label="Prorrateo" suffix="%" minFractionDigits={0} maxFractionDigits={2} />
          </div>
        </Dialog>

        <Dialog
          visible={!!resultado}
          onHide={() => setResultado(null)}
          header={resultado ? `${resultado.titulo} — Período ${resultado.periodo}` : ''}
          style={{ width: '650px' }}
          modal
          draggable={false}
        >
          {resultado && (
            <div className="resultado-contabilizar">
              <p>
                <b>Comprobantes procesados:</b> {resultado.data.comprobantesProcesados}
              </p>

              {resultado.data.asientosGenerados.length > 0 && (
                <>
                  <p>
                    <b>Asientos generados:</b>
                  </p>
                  <ul>
                    {resultado.data.asientosGenerados.map((a, i) => (
                      <li key={i}>
                        {a.modulo} — modelo {a.modelo}: asiento {a.ejercicio}/{a.numero}, {a.comprobantes}{' '}
                        comprobante(s), {a.lineas} línea(s), total {a.total}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {resultado.data.comprobantesOmitidos.length > 0 && (
                <>
                  <p>
                    <b>Comprobantes omitidos:</b>
                  </p>
                  <ul>
                    {resultado.data.comprobantesOmitidos.map((o, i) => (
                      <li key={i}>
                        {o.comprobante} ({o.modulo} / {o.tipo}): {o.motivo}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {resultado.data.errores.length > 0 && (
                <>
                  <p className="text-(--sig-peligro)">
                    <b>Errores:</b>
                  </p>
                  <ul className="text-(--sig-peligro)">
                    {resultado.data.errores.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </Dialog>
      </div>
    </FormProvider>
  );
}
