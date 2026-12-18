import { useState, useEffect } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputNumber } from 'primereact/inputnumber';
import { Dropdown } from 'primereact/dropdown';
import { Checkbox } from 'primereact/checkbox';
import { TabView, TabPanel } from 'primereact/tabview';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import * as cuentasApi from '../../api/cuentas';
import { useCentrosCosto } from '../../api/centrosCosto';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoSelect, CampoTexto } from '../../components/form/Campos';

const SALDO_OPTIONS = [
  { label: 'Debe', value: 'DEBE' },
  { label: 'Haber', value: 'HABER' },
];
const NATURALEZA_OPTIONS = [
  { label: 'Patrimonial', value: 'PATRIMONIAL' },
  { label: 'Resultado', value: 'RESULTADO' },
];

const EMPTY_FORM = {
  id: '',
  descripcion: '',
  saldo: null,
  naturaleza: null,
  imputable: true,
  monetaria: false,
  tipo: '',
  orden: '',
  id_padre: null,
};
const EMPTY_PRORRATEO = { centro_de_costo: null, porcentaje: '' };

// Modal compartido por ListadoCuentasPage y PlanDeCuentasPage. `cuenta` es la fila
// a editar (null = alta nueva); `cuentas` es el listado plano de la empresa, usado
// para el combo de Cuenta Padre.
const SIN_DATOS = [];

const esquemaForm = z.looseObject({
  id: requerido('El código de cuenta es requerido'),
  descripcion: requerido('La descripción es requerida'),
});

export default function CuentaDialog({ visible, onHide, onSaved, empresa, cuenta, cuentas, toast }) {
  const editMode = !!cuenta;
  const [activeTab, setActiveTab] = useState(0);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const valores = useWatch({ control: form.control });
  const [saving, setSaving] = useState(false);

  const { data: centrosCosto = SIN_DATOS } = useCentrosCosto(empresa, { enabled: visible, errorMessage: null });
  const [prorrateo, setProrrateo] = useState([]);
  const [prorrateoForm, setProrrateoForm] = useState(EMPTY_PRORRATEO);
  const [loadingProrrateo, setLoadingProrrateo] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setActiveTab(0);
    setProrrateoForm(EMPTY_PRORRATEO);
    if (cuenta) {
      form.reset({
        id: cuenta.id,
        descripcion: cuenta.descripcion ?? '',
        saldo: cuenta.saldo ?? null,
        naturaleza: cuenta.naturaleza ?? null,
        imputable: cuenta.imputable ?? true,
        monetaria: cuenta.monetaria ?? false,
        tipo: cuenta.tipo ?? '',
        orden: cuenta.orden ?? '',
        id_padre: cuenta.id_padre ?? null,
      });
      loadProrrateo(cuenta.id);
    } else {
      form.reset(EMPTY_FORM);
      setProrrateo([]);
    }
  }, [visible, cuenta]);

  async function loadProrrateo(cuentaId) {
    setLoadingProrrateo(true);
    try {
      const res = await cuentasApi.getCentrosCostoDeCuenta(cuentaId, empresa);
      setProrrateo(res.data.resultado);
    } catch {
      setProrrateo([]);
    } finally {
      setLoadingProrrateo(false);
    }
  }

  function handleFieldChange(name, value) {
    form.setValue(name, value);
  }

  function addProrrateo() {
    if (!prorrateoForm.centro_de_costo) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Elegí un centro de costo' });
      return;
    }
    if (prorrateo.some(p => p.centro_de_costo === prorrateoForm.centro_de_costo)) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Ese centro de costo ya está en la lista' });
      return;
    }
    const centro = centrosCosto.find(c => c.id === prorrateoForm.centro_de_costo);
    setProrrateo(prev => [
      ...prev,
      {
        centro_de_costo: prorrateoForm.centro_de_costo,
        descripcion: centro?.descripcion,
        porcentaje: prorrateoForm.porcentaje || 0,
      },
    ]);
    setProrrateoForm(EMPTY_PRORRATEO);
  }

  function removeProrrateo(row) {
    setProrrateo(prev => prev.filter(p => p.centro_de_costo !== row.centro_de_costo));
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const payload = {
        descripcion: valores.descripcion,
        saldo: valores.saldo,
        naturaleza: valores.naturaleza,
        imputable: valores.imputable,
        monetaria: valores.monetaria,
        tipo: valores.tipo,
        orden: valores.orden,
        id_padre: valores.id_padre,
      };
      const id = editMode ? cuenta.id : valores.id;
      if (editMode) {
        await cuentasApi.updateCuenta(id, empresa, payload);
      } else {
        await cuentasApi.createCuenta({ id, empresa, ...payload });
      }
      await cuentasApi.setCentrosCostoDeCuenta(
        id,
        empresa,
        prorrateo.map(p => ({
          centro_de_costo: p.centro_de_costo,
          porcentaje: p.porcentaje,
        })),
      );
      toast.current.show({
        severity: 'success',
        summary: 'OK',
        detail: editMode ? 'Cuenta actualizada' : 'Cuenta creada',
      });
      onSaved();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, avisarErrores(toast));

  const padreOptions = (cuentas || [])
    .filter(c => c.id !== valores.id)
    .map(c => ({ label: `${c.id} - ${c.descripcion ?? ''}`, value: c.id }));

  const centroOptions = centrosCosto.map(c => ({ label: `${c.id} - ${c.descripcion ?? ''}`, value: c.id }));

  const dialogFooter = (
    <div className="dialog-footer-btns mt-2">
      <Button label="Cancelar" icon="fa-solid fa-xmark" className="p-button-text" onClick={onHide} disabled={saving} />
      <Button label="Guardar" icon="fa-solid fa-check" onClick={handleSave} loading={saving} />
    </div>
  );

  return (
    <FormProvider {...form}>
      <Dialog
        visible={visible}
        onHide={onHide}
        header={editMode ? 'Modificar cuenta' : 'Agregar cuenta'}
        footer={dialogFooter}
        style={{ width: '750px' }}
        modal
        draggable={false}
        resizable={false}
      >
        <TabView activeIndex={activeTab} onTabChange={e => setActiveTab(e.index)}>
          <TabPanel header="Cuenta">
            <div className="form-grid">
              {!editMode && <CampoTexto name="id" label="Cuenta" required />}
              <CampoTexto name="descripcion" label="Descripción" required full />
              <CampoSelect
                name="id_padre"
                label="Cuenta Padre"
                options={padreOptions}
                filter
                showClear
                placeholder="Sin cuenta padre (rubro raíz)"
              />
              <CampoTexto name="tipo" label="Tipo" />
              <CampoSelect name="saldo" label="Saldo Habitual" options={SALDO_OPTIONS} showClear placeholder={null} />
              <CampoSelect
                name="naturaleza"
                label="Naturaleza"
                options={NATURALEZA_OPTIONS}
                showClear
                placeholder={null}
              />
              <CampoTexto name="orden" label="Orden" type="number" />
              <div className="form-field form-field--checkbox">
                <label className="checkbox-label">
                  <Checkbox checked={!!valores.imputable} onChange={e => handleFieldChange('imputable', e.checked)} />
                  Imputable
                </label>
              </div>
              <div className="form-field form-field--checkbox">
                <label className="checkbox-label">
                  <Checkbox checked={!!valores.monetaria} onChange={e => handleFieldChange('monetaria', e.checked)} />
                  Monetaria
                </label>
              </div>
            </div>
          </TabPanel>
          <TabPanel header="Centros de Costo">
            {!editMode && !valores.id ? (
              <div className="tab-empty-msg">
                <i className="fa-solid fa-circle-info" />
                <span>Completá el código de la cuenta para poder asignarle centros de costo.</span>
              </div>
            ) : (
              <div className="sub-tab">
                <div className="sub-form">
                  <div className="form-grid">
                    <div className="form-field">
                      <label>Centro de Costo</label>
                      <Dropdown
                        value={prorrateoForm.centro_de_costo}
                        options={centroOptions}
                        filter
                        showClear
                        onChange={e => setProrrateoForm(prev => ({ ...prev, centro_de_costo: e.value }))}
                      />
                    </div>
                    <div className="form-field">
                      <label>Porcentaje</label>
                      <InputNumber
                        value={prorrateoForm.porcentaje || null}
                        suffix="%"
                        minFractionDigits={0}
                        maxFractionDigits={2}
                        onValueChange={e => setProrrateoForm(prev => ({ ...prev, porcentaje: e.value }))}
                      />
                    </div>
                  </div>
                  <div className="sub-form-actions">
                    <Button label="Agregar" icon="fa-solid fa-plus" size="small" onClick={addProrrateo} />
                  </div>
                </div>
                <DataTable
                  value={prorrateo}
                  loading={loadingProrrateo}
                  size="small"
                  stripedRows
                  emptyMessage="Esta cuenta no tiene centros de costo asignados"
                >
                  <Column field="centro_de_costo" header="Centro de Costo" style={{ width: '160px' }} />
                  <Column field="descripcion" header="Descripción" />
                  <Column
                    field="porcentaje"
                    header="Porcentaje"
                    style={{ width: '110px' }}
                    body={row => `${row.porcentaje ?? 0}%`}
                  />
                  <Column
                    body={row => (
                      <div className="acciones-col">
                        <Button
                          icon="fa-solid fa-trash"
                          className="p-button-text p-button-sm p-button-danger"
                          onClick={() => removeProrrateo(row)}
                        />
                      </div>
                    )}
                    header="Acciones"
                    alignHeader="center"
                    style={{ width: '80px', textAlign: 'center' }}
                  />
                </DataTable>
              </div>
            )}
          </TabPanel>
        </TabView>
      </Dialog>
    </FormProvider>
  );
}
