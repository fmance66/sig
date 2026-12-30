import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import { toIsoDate } from '../../utils/dates';
import * as api from '../../api/conceptos';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores } from '../../utils/esquemas';
import { CampoFecha, CampoSelect, CampoTexto } from '../../components/form/Campos';
import { ordenarNumeros } from '../../utils/ordenarNumeros';

const LIQUIDACION_OPTIONS = [
  'MENSUAL',
  'QUINCENA_1',
  'QUINCENA_2',
  'AGUINALDO',
  'VACACIONES',
  'RENUNCIA',
  'DESPIDO',
  'OTROS',
].map(v => ({ label: v.replace('_', ' '), value: v }));

const EMPTY = {
  concepto: '',
  liquidacion: 'MENSUAL',
  unidad_manual: '',
  importe_manual: '',
  vigencia_desde: null,
  vigencia_hasta: null,
};

function vigenciaTemplate(row) {
  const desde = row.vigencia_desde ? new Date(row.vigencia_desde).toLocaleDateString('es-AR') : '';
  const hasta = row.vigencia_hasta ? new Date(row.vigencia_hasta).toLocaleDateString('es-AR') : '';
  if (!desde && !hasta) return '—';
  return `${desde} - ${hasta}`;
}

const esquemaForm = z.looseObject({});

export default function ConceptosTab({ empleadoId, empresa, grupoDeConceptos, toast }) {
  const [grupales, setGrupales] = useState([]);
  const [loadingGrupales, setLoadingGrupales] = useState(false);
  const [individuales, setIndividuales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (empleadoId) loadIndividuales();
  }, [empleadoId]);

  useEffect(() => {
    loadGrupales();
  }, [grupoDeConceptos, empresa]);

  async function loadIndividuales() {
    setLoading(true);
    try {
      const res = await api.getConceptosEmpleado(empleadoId);
      setIndividuales(res.data.resultado);
    } catch {
      toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los conceptos' });
    } finally {
      setLoading(false);
    }
  }

  async function loadGrupales() {
    if (!grupoDeConceptos || !empresa) {
      setGrupales([]);
      return;
    }
    setLoadingGrupales(true);
    try {
      const res = await api.getConceptosGrupo(grupoDeConceptos, empresa);
      setGrupales(res.data.resultado);
    } catch {
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudieron cargar los conceptos grupales',
      });
    } finally {
      setLoadingGrupales(false);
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
    if (!valores.concepto.trim()) {
      toast.current?.show({ severity: 'warn', summary: 'Atención', detail: 'El concepto es requerido' });
      return;
    }
    setSaving(true);
    try {
      await api.createConceptoEmpleado({
        empleado: empleadoId,
        concepto: valores.concepto,
        liquidacion: valores.liquidacion,
        unidad_manual: valores.unidad_manual,
        importe_manual: valores.importe_manual,
        vigencia_desde: toIsoDate(valores.vigencia_desde),
        vigencia_hasta: toIsoDate(valores.vigencia_hasta),
      });
      toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Concepto agregado' });
      cancelForm();
      loadIndividuales();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current?.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, avisarErrores(toast));

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar el concepto "${row.concepto}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteConceptoEmpleado(empleadoId, row.concepto, row.liquidacion, row.recibo);
          toast.current?.show({ severity: 'success', summary: 'OK', detail: 'Concepto eliminado' });
          loadIndividuales();
        } catch {
          toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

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
        <div className="form-section-title">Conceptos Grupales</div>
        <DataTable
          removableSort
          value={grupales}
          loading={loadingGrupales}
          emptyMessage={
            grupoDeConceptos ? 'No hay conceptos para este grupo' : 'El empleado no tiene grupo de conceptos asignado'
          }
          size="small"
          stripedRows
        >
          <Column sortable field="concepto" header="Concepto" style={{ width: '110px' }} />
          <Column sortable field="concepto_desc" header="Descripción" />
          <Column sortable field="simbolo_unidad" header="Unidad" style={{ width: '90px' }} />
          <Column
            sortable
            sortFunction={ordenarNumeros}
            field="importe_manual"
            header="Importe"
            style={{ width: '110px' }}
          />
          <Column sortable field="liquidacion" header="Liquidación" style={{ width: '130px' }} />
          <Column
            sortable
            sortField="vigencia_desde"
            body={vigenciaTemplate}
            header="Vigencia"
            style={{ width: '170px' }}
          />
        </DataTable>

        <div className="form-section-title">Conceptos Individuales</div>

        {!empleadoId ? (
          <div className="tab-empty-msg">
            <i className="fa-solid fa-circle-info" />
            <span>Guardá primero el legajo para administrar conceptos individuales.</span>
          </div>
        ) : (
          <>
            {showForm && (
              <div className="sub-form">
                <div className="form-grid">
                  <CampoTexto name="concepto" label="Concepto" required />
                  <CampoSelect
                    name="liquidacion"
                    label="Liquidación"
                    options={LIQUIDACION_OPTIONS}
                    showClear
                    placeholder={null}
                  />
                  <CampoTexto name="unidad_manual" label="Unidad" type="number" />
                  <CampoTexto name="importe_manual" label="Importe" type="number" />
                  <CampoFecha
                    name="vigencia_desde"
                    label="Desde"
                    dateFormat="dd/mm/yy"
                    showIcon
                    showButtonBar={false}
                  />
                  <CampoFecha
                    name="vigencia_hasta"
                    label="Hasta"
                    dateFormat="dd/mm/yy"
                    showIcon
                    showButtonBar={false}
                  />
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

            <div className="sub-tab-header pt-1">
              {!showForm && <Button label="Nuevo concepto" icon="fa-solid fa-plus" size="small" onClick={openNew} />}
            </div>

            <DataTable
              removableSort
              value={individuales}
              loading={loading}
              emptyMessage="No hay conceptos individuales registrados"
              size="small"
              stripedRows
            >
              <Column sortable field="concepto" header="Concepto" style={{ width: '110px' }} />
              <Column sortable field="concepto_desc" header="Descripción" />
              <Column
                sortable
                sortFunction={ordenarNumeros}
                field="unidad_manual"
                header="Unidad"
                style={{ width: '90px' }}
              />
              <Column
                sortable
                sortFunction={ordenarNumeros}
                field="importe_manual"
                header="Importe"
                style={{ width: '110px' }}
              />
              <Column sortable field="liquidacion" header="Liquidación" style={{ width: '130px' }} />
              <Column
                sortable
                sortField="vigencia_desde"
                body={vigenciaTemplate}
                header="Vigencia"
                style={{ width: '170px' }}
              />
              <Column
                body={accionesTemplate}
                header="Acciones"
                alignHeader="center"
                style={{ width: '70px', textAlign: 'center' }}
              />
            </DataTable>
          </>
        )}
      </div>
    </FormProvider>
  );
}
