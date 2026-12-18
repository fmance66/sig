import { useState, useEffect } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import * as personasApi from '../../api/ivaPersonas';
import { useTiposComprobante } from '../../api/ivaTiposComprobante';
import { usePuntosVenta } from '../../api/ivaPuntosVenta';
import { useModelosComprobante } from '../../api/ivaModelosComprobante';
import { useCondicionesVenta } from '../../api/ivaCondicionesVenta';
import { useMonedas } from '../../api/monedas';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoSelect, CampoTextarea, CampoTexto } from '../../components/form/Campos';

const EMPTY_FORM = {
  id: '',
  razon_social: '',
  nombre_comercial: '',
  tipo_documento: '',
  numero_documento: '',
  condicion_iva: '',
  numero_ib: '',
  grupo: '',
  direccion: '',
  localidad: '',
  provincia: '',
  pais: '',
  cpa: '',
  orden: '',
  observaciones: '',
  tipo: null,
  letra: '',
  punto: null,
  modelo: null,
  moneda: null,
  rubro: '',
  condicion_venta: null,
};

// Modal compartido por Proveedor (modulo COMPRA) y Cliente (modulo VENTA) —
// misma tabla iva_persona, mismo formulario, solo cambia el texto según `modulo`.
const SIN_DATOS = [];

const esquemaForm = z.looseObject({
  id: requerido('El código es requerido'),
  razon_social: requerido('La razón social es requerida'),
});

export default function PersonaDialog({ visible, onHide, onSaved, empresa, modulo, persona, toast }) {
  const editMode = !!persona;
  const etiqueta = modulo === 'VENTA' ? 'Cliente' : 'Proveedor';
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const valores = useWatch({ control: form.control });
  const [saving, setSaving] = useState(false);

  const combo = { enabled: visible, errorMessage: null };
  const { data: tiposComprobante = SIN_DATOS } = useTiposComprobante(empresa, combo);
  const { data: puntosVenta = SIN_DATOS } = usePuntosVenta(empresa, combo);
  const { data: modelos = SIN_DATOS } = useModelosComprobante(empresa, combo);
  const { data: condicionesVenta = SIN_DATOS } = useCondicionesVenta(empresa, combo);
  const { data: monedas = SIN_DATOS } = useMonedas(combo);

  useEffect(() => {
    if (!visible) return;
    if (persona) {
      form.reset({
        id: persona.id,
        razon_social: persona.razon_social ?? '',
        nombre_comercial: persona.nombre_comercial ?? '',
        tipo_documento: persona.tipo_documento ?? '',
        numero_documento: persona.numero_documento ?? '',
        condicion_iva: persona.condicion_iva ?? '',
        numero_ib: persona.numero_ib ?? '',
        grupo: persona.grupo ?? '',
        direccion: persona.direccion ?? '',
        localidad: persona.localidad ?? '',
        provincia: persona.provincia ?? '',
        pais: persona.pais ?? '',
        cpa: persona.cpa ?? '',
        orden: persona.orden ?? '',
        observaciones: persona.observaciones ?? '',
        tipo: persona.tipo ?? null,
        letra: persona.letra ?? '',
        punto: persona.punto ?? null,
        modelo: persona.modelo ?? null,
        moneda: persona.moneda ?? null,
        rubro: persona.rubro ?? '',
        condicion_venta: persona.condicion_venta ?? null,
      });
    } else {
      form.reset(EMPTY_FORM);
    }
  }, [visible, persona]);

  function handleFieldChange(name, value) {
    form.setValue(name, value);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const payload = { ...valores };
      delete payload.id;
      if (editMode) {
        await personasApi.updatePersona(modulo, persona.id, empresa, payload);
        toast.current.show({ severity: 'success', summary: 'OK', detail: `${etiqueta} actualizado` });
      } else {
        await personasApi.createPersona({ modulo, id: valores.id, empresa, ...payload });
        toast.current.show({ severity: 'success', summary: 'OK', detail: `${etiqueta} creado` });
      }
      onSaved();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, avisarErrores(toast));

  const modelosDelModulo = modelos.filter(m => m.modulo === modulo);
  const tipoOptions = tiposComprobante.map(t => ({ label: `${t.id} - ${t.descripcion ?? ''}`, value: t.id }));
  const puntoOptions = puntosVenta.map(p => ({ label: `${p.punto} - ${p.nombre ?? ''}`, value: p.punto }));
  const modeloOptions = modelosDelModulo.map(m => ({ label: `${m.id} - ${m.descripcion ?? ''}`, value: m.id }));
  const condicionVentaOptions = condicionesVenta.map(c => ({ label: c.descripcion, value: c.id }));
  const monedaOptions = monedas.map(m => ({ label: `${m.id} - ${m.nombre ?? ''}`, value: m.id }));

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
        header={editMode ? `Modificar ${etiqueta.toLowerCase()}` : `Agregar ${etiqueta.toLowerCase()}`}
        footer={dialogFooter}
        style={{ width: '850px' }}
        modal
        draggable={false}
        resizable={false}
      >
        <div className="form-grid">
          {!editMode && <CampoTexto name="id" label="Código" required />}
          <CampoTexto name="razon_social" label="Razón Social" required full />
          <CampoTexto name="nombre_comercial" label="Nombre Comercial" />
          <CampoTexto name="grupo" label="Grupo" />
          <CampoTexto name="tipo_documento" label="Tipo Documento" placeholder="CUIT / DNI / CUIL" />
          <CampoTexto name="numero_documento" label="Número Documento" />
          <CampoTexto name="condicion_iva" label="Condición IVA" placeholder="Responsable Inscripto, Monotributo..." />
          <CampoTexto name="numero_ib" label="Número IB" />
          <CampoTexto name="direccion" label="Dirección" full />
          <div className="form-row-12">
            <CampoTexto name="localidad" label="Localidad" span={4} />
            <CampoTexto name="provincia" label="Provincia" span={4} />
            <CampoTexto name="pais" label="País" span={4} />
          </div>
          <CampoTexto name="cpa" label="CPA" />
          <CampoTexto name="orden" label="Orden" type="number" />

          <div className="form-field form-field--full" style={{ marginTop: '0.25rem' }}>
            <label
              style={{
                fontSize: '0.82rem',
                fontWeight: 700,
                color: 'var(--sig-texto)',
                borderBottom: '1px solid var(--sig-borde)',
                paddingBottom: '0.3rem',
              }}
            >
              Valores por defecto para nuevos comprobantes
            </label>
          </div>
          <CampoSelect name="tipo" label="Tipo" options={tipoOptions} filter showClear placeholder={null} />
          <div className="form-row-12">
            <div className="form-field" style={{ gridColumn: 'span 4' }}>
              <label>Letra</label>
              <InputText
                name="letra"
                value={valores.letra}
                maxLength={1}
                onChange={e => handleFieldChange('letra', e.target.value.toUpperCase())}
              />
            </div>
            <CampoSelect
              name="punto"
              label="Punto de Venta"
              span={8}
              options={puntoOptions}
              filter
              showClear
              placeholder={null}
            />
          </div>
          <CampoSelect
            name="modelo"
            label="Modelo de Comprobante"
            options={modeloOptions}
            filter
            showClear
            placeholder={null}
          />
          <CampoSelect name="moneda" label="Moneda" options={monedaOptions} filter showClear placeholder={null} />
          <CampoTexto name="rubro" label="Rubro" />
          <CampoSelect
            name="condicion_venta"
            label="Condición de Venta"
            options={condicionVentaOptions}
            filter
            showClear
            placeholder={null}
          />
          <CampoTextarea name="observaciones" label="Observaciones" full rows={3} autoResize={false} />
        </div>
      </Dialog>
    </FormProvider>
  );
}
