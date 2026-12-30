import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../../components/BuscadorTabla';
import { toIsoDate } from '../../../utils/dates';
import { getConceptosGeneral, createConceptoGeneral, deleteConceptoGeneral } from '../../../api/conceptos';
import { useEmpresa } from '../../../context/EmpresaContext';
import BotonVolver from '../../../components/BotonVolver';
import './conceptos.css';
import { useNotificar } from '../../../context/NotificacionesContext';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../../utils/esquemas';
import { CampoFecha, CampoSelect, CampoTexto } from '../../../components/form/Campos';
import { useRecordado } from '../../../utils/useRecordado';
import { ordenarNumeros } from '../../../utils/ordenarNumeros';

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

const esquemaForm = z.looseObject({
  concepto: requerido('El concepto es requerido'),
});

export default function ConceptoGeneralPage() {
  const { empresa } = useEmpresa();
  const [registros, setRegistros] = useState([]);
  const [loading, setLoading] = useState(false);
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [showForm, setShowForm] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY });
  const [saving, setSaving] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    if (empresa) load();
  }, [empresa?.id]);

  async function load() {
    setLoading(true);
    try {
      const res = await getConceptosGeneral(empresa.id);
      setRegistros(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el listado' });
    } finally {
      setLoading(false);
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
    setSaving(true);
    try {
      await createConceptoGeneral({
        concepto: valores.concepto,
        empresa: empresa.id,
        liquidacion: valores.liquidacion,
        unidad_manual: valores.unidad_manual,
        importe_manual: valores.importe_manual,
        vigencia_desde: toIsoDate(valores.vigencia_desde),
        vigencia_hasta: toIsoDate(valores.vigencia_hasta),
      });
      toast.current.show({ severity: 'success', summary: 'OK', detail: 'Concepto agregado' });
      cancelForm();
      load();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, avisarErrores(toast));

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar el concepto "${row.concepto}" del grupo general?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await deleteConceptoGeneral(empresa.id, row.concepto, row.liquidacion, row.recibo);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Concepto eliminado' });
          load();
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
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

  const tableHeader = (
    <div className="table-toolbar my-2">
      <BuscadorTabla value={globalFilter} onChange={setGlobalFilter} placeholder="Buscar por concepto..." />
      {!showForm && <Button label="Agregar concepto" icon="fa-solid fa-plus" size="small" onClick={openNew} />}
    </div>
  );

  return (
    <FormProvider {...form}>
      <div className="page-conceptos">
        <div className="page-header-row">
          <BotonVolver />
          <h2 className="page-title">
            <i className="fa-solid fa-earth-americas" /> Grupo General de Conceptos
          </h2>
        </div>
        <p className="conceptos-subtitle">Conceptos que se aplican a todos los empleados.</p>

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
              <CampoFecha name="vigencia_desde" label="Desde" dateFormat="dd/mm/yy" showIcon showButtonBar={false} />
              <CampoFecha name="vigencia_hasta" label="Hasta" dateFormat="dd/mm/yy" showIcon showButtonBar={false} />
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

        <DataTable
          value={registros}
          loading={loading}
          globalFilter={globalFilter}
          globalFilterFields={['concepto', 'concepto_desc']}
          header={tableHeader}
          emptyMessage="No hay conceptos generales registrados"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="concepto" header="Concepto" sortable style={{ width: '110px' }} />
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
          <Column field="liquidacion" header="Liquidación" sortable style={{ width: '130px' }} />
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
            style={{ width: '80px', textAlign: 'center' }}
          />
        </DataTable>
      </div>
    </FormProvider>
  );
}
