import { useState, useEffect } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { TabView, TabPanel } from 'primereact/tabview';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import * as tiposApi from '../../api/ivaTiposComprobante';
import { useMonedas } from '../../api/monedas';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoCheckbox, CampoSelect, CampoTexto } from '../../components/form/Campos';

const DOCUMENTO_OPTIONS = [
  { label: 'Factura', value: 'FACTURA' },
  { label: 'Factura Nota de Crédito', value: 'FACTURA_NC' },
  { label: 'Factura Nota de Débito', value: 'FACTURA_ND' },
  { label: 'Documento', value: 'DOCUMENTO' },
];
const SALDO_OPTIONS = [
  { label: 'Suma', value: 'SUMA' },
  { label: 'Resta', value: 'RESTA' },
  { label: 'No Calcula', value: 'NO_CALCULA' },
];
const CONCEPTO_OPTIONS = [
  { label: 'Producto', value: 'PRODUCTO' },
  { label: 'Servicio', value: 'SERVICIO' },
  { label: 'Producto y Servicio', value: 'PRODSERV' },
  { label: 'Bien de Uso', value: 'BIENDEUSO' },
  { label: 'Locación', value: 'LOCACION' },
];

const EMPTY_FORM = {
  id: '',
  descripcion: '',
  documento: null,
  saldo: null,
  moneda: null,
  concepto_cmp: null,
  concepto_vta: null,
  save_tipo: false,
  save_punto: false,
  campo_hasta: false,
  color: '',
  orden: '',
};
const EMPTY_LETRA = { letra: '', punto: '', tipo_afip: null };

// Modal compartido por TipoComprobantePage. `tipo` es la fila a editar
// (null = alta nueva). Tab "Letras" es un sub-recurso que se reemplaza
// entero al guardar (igual que Centros de Costo en CuentaDialog).
const SIN_DATOS = [];

const esquemaForm = z.looseObject({
  id: requerido('El código es requerido'),
  descripcion: requerido('La descripción es requerida'),
});

export default function TipoComprobanteDialog({ visible, onHide, onSaved, empresa, tipo, toast }) {
  const editMode = !!tipo;
  const [activeTab, setActiveTab] = useState(0);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const valores = useWatch({ control: form.control });
  const [saving, setSaving] = useState(false);

  const { data: monedas = SIN_DATOS } = useMonedas({ enabled: visible, errorMessage: null });
  const [tiposAfip, setTiposAfip] = useState([]);
  const [letras, setLetras] = useState([]);
  const [letraForm, setLetraForm] = useState(EMPTY_LETRA);
  const [loadingLetras, setLoadingLetras] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setActiveTab(0);
    setLetraForm(EMPTY_LETRA);
    if (tipo) {
      form.reset({
        id: tipo.id,
        descripcion: tipo.descripcion ?? '',
        documento: tipo.documento ?? null,
        saldo: tipo.saldo ?? null,
        moneda: tipo.moneda ?? null,
        concepto_cmp: tipo.concepto_cmp ?? null,
        concepto_vta: tipo.concepto_vta ?? null,
        save_tipo: tipo.save_tipo ?? false,
        save_punto: tipo.save_punto ?? false,
        campo_hasta: tipo.campo_hasta ?? false,
        color: tipo.color ?? '',
        orden: tipo.orden ?? '',
      });
      loadLetras(tipo.id);
    } else {
      form.reset(EMPTY_FORM);
      setLetras([]);
    }
    tiposApi
      .getTiposAfip()
      .then(res => setTiposAfip(res.data.resultado))
      .catch(() => setTiposAfip([]));
  }, [visible, tipo]);

  async function loadLetras(id) {
    setLoadingLetras(true);
    try {
      const res = await tiposApi.getLetras(id, empresa);
      setLetras(res.data.resultado);
    } catch {
      setLetras([]);
    } finally {
      setLoadingLetras(false);
    }
  }

  function addLetra() {
    if (!letraForm.letra.trim()) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Ingresá una letra' });
      return;
    }
    setLetras(prev => [...prev, { ...letraForm }]);
    setLetraForm(EMPTY_LETRA);
  }

  function removeLetra(idx) {
    setLetras(prev => prev.filter((_, i) => i !== idx));
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const payload = { ...valores };
      delete payload.id;
      const id = editMode ? tipo.id : valores.id;
      if (editMode) {
        await tiposApi.updateTipoComprobante(id, empresa, payload);
      } else {
        await tiposApi.createTipoComprobante({ id, empresa, ...payload });
      }
      await tiposApi.setLetras(
        id,
        empresa,
        letras.map(l => ({
          letra: l.letra,
          punto: l.punto || null,
          tipo_afip: l.tipo_afip,
        })),
      );
      toast.current.show({
        severity: 'success',
        summary: 'OK',
        detail: editMode ? 'Tipo de comprobante actualizado' : 'Tipo de comprobante creado',
      });
      onSaved();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, avisarErrores(toast));

  const monedaOptions = monedas.map(m => ({ label: `${m.id} - ${m.nombre ?? ''}`, value: m.id }));
  const tipoAfipOptions = tiposAfip.map(t => ({ label: `${t.id} - ${t.descripcion ?? ''}`, value: t.id }));
  const tipoAfipDescripcion = id => tiposAfip.find(t => t.id === id)?.descripcion ?? '';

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
        header={editMode ? 'Modificar tipo de comprobante' : 'Agregar tipo de comprobante'}
        footer={dialogFooter}
        style={{ width: '800px' }}
        modal
        draggable={false}
        resizable={false}
      >
        <TabView className="iva-tabs" activeIndex={activeTab} onTabChange={e => setActiveTab(e.index)}>
          <TabPanel header="Tipo">
            <div className="form-grid">
              {!editMode && <CampoTexto name="id" label="Código" required />}
              <CampoTexto name="descripcion" label="Descripción" required full />
              <CampoSelect
                name="documento"
                label="Documento"
                options={DOCUMENTO_OPTIONS}
                showClear
                placeholder={null}
              />
              <CampoSelect name="saldo" label="Saldo" options={SALDO_OPTIONS} showClear placeholder={null} />
              <CampoSelect
                name="concepto_cmp"
                label="Concepto Compra"
                options={CONCEPTO_OPTIONS}
                showClear
                placeholder={null}
              />
              <CampoSelect
                name="concepto_vta"
                label="Concepto Venta"
                options={CONCEPTO_OPTIONS}
                showClear
                placeholder={null}
              />
              <CampoSelect name="moneda" label="Moneda" options={monedaOptions} filter showClear placeholder={null} />
              <CampoTexto name="color" label="Color" placeholder="#RRGGBB" />
              <div className="form-row-12">
                <CampoTexto name="orden" label="Orden" span={6} type="number" />
                <CampoCheckbox name="campo_hasta" label="Campo Hasta" span={2} />
                <CampoCheckbox name="save_tipo" label="Guardar Tipo" span={2} />
                <CampoCheckbox name="save_punto" label="Guardar Punto" span={2} />
              </div>
            </div>
          </TabPanel>
          <TabPanel header="Letras">
            {!editMode && !valores.id ? (
              <div className="tab-empty-msg">
                <i className="fa-solid fa-circle-info" />
                <span>Completá el código del tipo de comprobante para poder asignarle letras.</span>
              </div>
            ) : (
              <div className="sub-tab">
                <div className="sub-form">
                  <div className="form-grid">
                    <div className="form-field">
                      <label>Letra</label>
                      <InputText
                        value={letraForm.letra}
                        maxLength={1}
                        onChange={e => setLetraForm(prev => ({ ...prev, letra: e.target.value.toUpperCase() }))}
                      />
                    </div>
                    <div className="form-field">
                      <label>Punto</label>
                      <InputText
                        value={letraForm.punto}
                        type="number"
                        onChange={e => setLetraForm(prev => ({ ...prev, punto: e.target.value }))}
                      />
                    </div>
                    <div className="form-field form-field--full">
                      <label>Tipo AFIP</label>
                      <Dropdown
                        value={letraForm.tipo_afip}
                        options={tipoAfipOptions}
                        filter
                        showClear
                        onChange={e => setLetraForm(prev => ({ ...prev, tipo_afip: e.value }))}
                      />
                    </div>
                  </div>
                  <div className="sub-form-actions">
                    <Button label="Agregar" icon="fa-solid fa-plus" size="small" onClick={addLetra} />
                  </div>
                </div>
                <DataTable
                  value={letras}
                  loading={loadingLetras}
                  size="small"
                  stripedRows
                  emptyMessage="Este tipo de comprobante no tiene letras asignadas"
                >
                  <Column field="letra" header="Letra" style={{ width: '80px' }} />
                  <Column field="punto" header="Punto" style={{ width: '100px' }} body={l => l.punto || '—'} />
                  <Column body={l => tipoAfipDescripcion(l.tipo_afip) || l.tipo_afip || '—'} header="Tipo AFIP" />
                  <Column
                    body={(row, { rowIndex }) => (
                      <div className="acciones-col">
                        <Button
                          icon="fa-solid fa-trash"
                          className="p-button-text p-button-sm p-button-danger"
                          onClick={() => removeLetra(rowIndex)}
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
