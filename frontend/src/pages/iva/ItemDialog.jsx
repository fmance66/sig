import { useState, useEffect } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import * as itemsApi from '../../api/ivaItems';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoCheckbox, CampoNumero, CampoTexto } from '../../components/form/Campos';

const EMPTY_FORM = {
  id: '',
  descripcion: '',
  grupo: '',
  unidad: '',
  ivainc: false,
  alicuota: null,
  rubro: '',
  calcular: true,
  orden: '',
};

// Modal compartido por Ítem de Compra (modulo COMPRA) y Ítem de Venta
// (modulo VENTA) — misma tabla iva_item, mismo formulario.
const esquemaForm = z.looseObject({
  id: requerido('El código es requerido'),
  descripcion: requerido('La descripción es requerida'),
});

export default function ItemDialog({ visible, onHide, onSaved, empresa, modulo, item, toast }) {
  const editMode = !!item;
  const etiqueta = modulo === 'VENTA' ? 'ítem de venta' : 'ítem de compra';
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (item) {
      form.reset({
        id: item.id,
        descripcion: item.descripcion ?? '',
        grupo: item.grupo ?? '',
        unidad: item.unidad ?? '',
        ivainc: item.ivainc ?? false,
        alicuota: item.alicuota ?? null,
        rubro: item.rubro ?? '',
        calcular: item.calcular ?? true,
        orden: item.orden ?? '',
      });
    } else {
      form.reset(EMPTY_FORM);
    }
  }, [visible, item]);

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      const payload = { ...valores };
      delete payload.id;
      if (editMode) {
        await itemsApi.updateItem(modulo, item.id, empresa, payload);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Ítem actualizado' });
      } else {
        await itemsApi.createItem({ modulo, id: valores.id, empresa, ...payload });
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Ítem creado' });
      }
      onSaved();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, avisarErrores(toast));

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
        header={editMode ? `Modificar ${etiqueta}` : `Agregar ${etiqueta}`}
        footer={dialogFooter}
        style={{ width: '650px' }}
        modal
        draggable={false}
        resizable={false}
      >
        <div className="form-grid">
          {!editMode && <CampoTexto name="id" label="Código" required />}
          <CampoTexto name="descripcion" label="Descripción" required full />
          <CampoTexto name="grupo" label="Grupo" />
          <CampoTexto name="unidad" label="Unidad" />
          <CampoTexto name="rubro" label="Rubro" />
          <div className="form-row-12">
            <CampoNumero
              name="alicuota"
              label="Alícuota"
              span={6}
              suffix="%"
              minFractionDigits={0}
              maxFractionDigits={2}
            />
            <CampoCheckbox name="ivainc" label="IVA incluido" span={3} />
            <CampoCheckbox name="calcular" label="Calcular" span={3} />
          </div>
          <CampoTexto name="orden" label="Orden" type="number" />
        </div>
      </Dialog>
    </FormProvider>
  );
}
