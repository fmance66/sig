import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputNumber } from 'primereact/inputnumber';
import { Dropdown } from 'primereact/dropdown';
import { Checkbox } from 'primereact/checkbox';
import { TabView, TabPanel } from 'primereact/tabview';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import * as comprobantesApi from '../../api/ivaComprobantes';
import { usePersonas } from '../../api/ivaPersonas';
import * as tiposComprobanteApi from '../../api/ivaTiposComprobante';
import { useTiposComprobante } from '../../api/ivaTiposComprobante';
import { usePuntosVenta } from '../../api/ivaPuntosVenta';
import { usePeriodosIva } from '../../api/ivaPeriodos';
import { useCondicionesVenta } from '../../api/ivaCondicionesVenta';
import { useImpuestos } from '../../api/ivaImpuestos';
import * as itemsApi from '../../api/ivaItems';
import { useMonedas } from '../../api/monedas';
import { toDate, toIsoDate } from '../../utils/dates';
import { requerido } from '../../utils/esquemas';
import {
  CampoCheckbox,
  CampoFecha,
  CampoNumero,
  CampoSelect,
  CampoTextarea,
  CampoTexto,
} from '../../components/form/Campos';

const CONCEPTO_OPTIONS = [
  { label: 'Producto', value: 'PRODUCTO' },
  { label: 'Servicio', value: 'SERVICIO' },
  { label: 'Producto y Servicio', value: 'PRODSERV' },
  { label: 'Bien de Uso', value: 'BIENDEUSO' },
  { label: 'Locación', value: 'LOCACION' },
];

const money = v =>
  v === null || v === undefined
    ? '0,00'
    : Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const EMPTY_IDENTITY = {
  persona: null,
  tipo: null,
  letra: '',
  punto: '',
  comprobante: '',
  fecha: null,
  periodo: null,
};
const EMPTY_FORM = {
  servicio_desde: null,
  servicio_hasta: null,
  numero_hasta: '',
  numero_aux: '',
  moneda: null,
  cotizacion: 1,
  concepto: null,
  rubro: '',
  provincia: '',
  condicion_venta: null,
  prorrateo: null,
  razon_social: '',
  tipo_documento: '',
  numero_documento: '',
  condicion_iva: '',
  numero_ib: '',
  localidad: '',
  observaciones: '',
  anulado: false,
  empresa_lote: '',
  orden: '',
};
const EMPTY_LINEA_IMPUESTO = { impuesto: null, rubro: '', alicuota: null, importe: null, calculo: '', imputacion: '' };
const EMPTY_LINEA_ITEM = {
  item: null,
  cantidad: null,
  precio: null,
  ivainc: false,
  importe: null,
  alicuota: null,
  iva: null,
  interno: null,
};

// Modal compartido por Comprobante de Compra (modulo COMPRA, etiqueta "Proveedor")
// y Comprobante de Venta (modulo VENTA, etiqueta "Cliente"). Alta en dos fases:
// mientras no existe el header en el backend (creado === null) solo se puede
// completar la identidad (Persona/Tipo/Letra/Punto/Número/Fecha/Período) — recién
// al guardar esa identidad se habilitan Importes/Items, porque sus endpoints
// necesitan que el comprobante ya exista. Por eso, a diferencia de los demás
// modales del proyecto, "Guardar" NO cierra el diálogo: cerrar es una acción
// aparte ("Cerrar"), para poder seguir cargando impuestos/ítems sin perder
// el formulario.
const SIN_DATOS = [];

// El comprobante se guarda como "L PPPPP NNNNNNNN" (lo arma el backend al crearlo, ver
// backend/src/lib/numeroComprobante.js). Acá se separa para mostrar cada parte en su campo.
function separarNumero(comprobante) {
  const [, letra, punto, numero] = /^([A-Z]) (\d{5}) (\d{8})$/.exec(comprobante ?? '') ?? [];
  return numero ? { letra, punto, comprobante: numero } : { letra: '', punto: '', comprobante };
}

// Para los tipos que no tienen letras cargadas en Tipos de Comprobante.
const LETRAS_HABITUALES = ['A', 'B', 'C', 'E', 'M'];

const digitos = (max, mensaje) =>
  requerido(mensaje).refine(
    v => String(v ?? '').trim() === '' || new RegExp(`^\\d{1,${max}}$`).test(String(v).trim()),
    `Solo números, hasta ${max} dígitos`,
  );

// Cabecera = identidad + datos; las líneas de impuestos e ítems se cargan aparte.
const esquemaCabecera = (etiqueta, esNuevo) =>
  z.looseObject({
    persona: requerido(`Elegí un ${etiqueta.toLowerCase()}`),
    tipo: requerido('Elegí el tipo'),
    // Letra, punto y número quedan fijos una vez creado: solo se validan en el alta.
    ...(esNuevo && {
      letra: requerido('Elegí la letra'),
      punto: digitos(5, 'Ingresá el punto'),
      comprobante: digitos(8, 'Ingresá el número'),
    }),
    fecha: requerido('Ingresá la fecha'),
  });

const cabeceraVacia = () => ({ ...EMPTY_IDENTITY, fecha: new Date(), ...EMPTY_FORM });

export default function ComprobanteDialog({ visible, onHide, empresa, modulo, comprobanteRef, toast }) {
  const etiqueta = modulo === 'VENTA' ? 'Cliente' : 'Proveedor';
  const editandoExistente = !!comprobanteRef;

  const [activeTab, setActiveTab] = useState(0);
  const [creado, setCreado] = useState(null); // header completo devuelto por el backend, null hasta la primera creación
  const form = useForm({ resolver: zodResolver(esquemaCabecera(etiqueta, !creado)), defaultValues: cabeceraVacia() });
  const tipo = useWatch({ control: form.control, name: 'tipo' });
  const letra = useWatch({ control: form.control, name: 'letra' });
  const [saving, setSaving] = useState(false);
  const [cargando, setCargando] = useState(false);

  const combo = { enabled: visible, errorMessage: null };
  const { data: personas = SIN_DATOS } = usePersonas(modulo, empresa, combo);
  const { data: tiposComprobante = SIN_DATOS } = useTiposComprobante(empresa, combo);
  const { data: letrasDelTipo = SIN_DATOS } = useQuery({
    queryKey: ['letrasTipoComprobante', empresa, tipo],
    queryFn: () => tiposComprobanteApi.getLetras(tipo, empresa).then(res => res.data.resultado),
    enabled: visible && !!tipo && !!empresa,
  });
  const { data: puntosVenta = SIN_DATOS } = usePuntosVenta(empresa, combo);
  const { data: periodos = SIN_DATOS } = usePeriodosIva(empresa, combo);
  const { data: condicionesVenta = SIN_DATOS } = useCondicionesVenta(empresa, combo);
  const { data: monedas = SIN_DATOS } = useMonedas(combo);
  const { data: impuestosCatalogo = SIN_DATOS } = useImpuestos(empresa, combo);
  const [itemsCatalogo, setItemsCatalogo] = useState([]);

  const [impuestosList, setImpuestosList] = useState([]);
  const [itemsList, setItemsList] = useState([]);
  const [lineaImpuesto, setLineaImpuesto] = useState(EMPTY_LINEA_IMPUESTO);
  const [lineaItem, setLineaItem] = useState(EMPTY_LINEA_ITEM);

  useEffect(() => {
    if (!visible) return;
    setActiveTab(0);
    setLineaImpuesto(EMPTY_LINEA_IMPUESTO);
    setLineaItem(EMPTY_LINEA_ITEM);
    if (comprobanteRef) {
      loadExistente(comprobanteRef);
    } else {
      form.reset(cabeceraVacia());
      setCreado(null);
      setImpuestosList([]);
      setItemsList([]);
    }
    if (empresa) {
      itemsApi
        .getItems(modulo, empresa)
        .then(res => setItemsCatalogo(res.data.resultado))
        .catch(() => setItemsCatalogo([]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, comprobanteRef, empresa, modulo]);

  async function loadExistente(ref) {
    setCargando(true);
    try {
      const res = await comprobantesApi.getComprobante(ref.modulo, ref.tipo, ref.comprobante, ref.persona, ref.empresa);
      const b = res.data.resultado;
      setCreado(b);
      form.reset({
        persona: b.persona,
        tipo: b.tipo,
        ...separarNumero(b.comprobante),
        fecha: toDate(b.fecha),
        periodo: b.periodo ?? null,
        servicio_desde: toDate(b.servicio_desde),
        servicio_hasta: toDate(b.servicio_hasta),
        numero_hasta: b.numero_hasta ?? '',
        numero_aux: b.numero_aux ?? '',
        moneda: b.moneda ?? null,
        cotizacion: b.cotizacion ?? 1,
        concepto: b.concepto ?? null,
        rubro: b.rubro ?? '',
        provincia: b.provincia ?? '',
        condicion_venta: b.condicion_venta ?? null,
        prorrateo: b.prorrateo ?? null,
        razon_social: b.razon_social ?? '',
        tipo_documento: b.tipo_documento ?? '',
        numero_documento: b.numero_documento ?? '',
        condicion_iva: b.condicion_iva ?? '',
        numero_ib: b.numero_ib ?? '',
        localidad: b.localidad ?? '',
        observaciones: b.observaciones ?? '',
        anulado: b.anulado ?? false,
        empresa_lote: b.empresa_lote ?? '',
        orden: b.orden ?? '',
      });
      setImpuestosList(b.impuestos ?? []);
      setItemsList(b.items ?? []);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el comprobante' });
    } finally {
      setCargando(false);
    }
  }

  // Al elegir la persona se completan con su ficha los campos que estén vacíos.
  function handlePersonaChange(personaId) {
    const p = personas.find(x => x.id === personaId);
    if (!p) return;
    const v = form.getValues();
    const completar = (campo, valor, vacio = !v[campo]) => {
      if (vacio && valor != null && valor !== '') form.setValue(campo, valor);
    };
    completar('tipo', p.tipo, v.tipo == null);
    completar('letra', p.letra);
    completar('punto', p.punto);
    [
      'razon_social',
      'tipo_documento',
      'numero_documento',
      'condicion_iva',
      'numero_ib',
      'localidad',
      'provincia',
      'rubro',
    ].forEach(campo => completar(campo, p[campo]));
    completar('moneda', p.moneda, v.moneda == null);
    completar('condicion_venta', p.condicion_venta, v.condicion_venta == null);
  }

  const handleGuardar = form.handleSubmit(async v => {
    setSaving(true);
    try {
      const payload = {
        fecha: toIsoDate(v.fecha),
        periodo: v.periodo,
        servicio_desde: toIsoDate(v.servicio_desde),
        servicio_hasta: toIsoDate(v.servicio_hasta),
        numero_hasta: v.numero_hasta,
        numero_aux: v.numero_aux,
        moneda: v.moneda,
        cotizacion: v.cotizacion,
        concepto: v.concepto,
        rubro: v.rubro,
        provincia: v.provincia,
        condicion_venta: v.condicion_venta,
        prorrateo: v.prorrateo,
        razon_social: v.razon_social,
        tipo_documento: v.tipo_documento,
        numero_documento: v.numero_documento,
        condicion_iva: v.condicion_iva,
        numero_ib: v.numero_ib,
        localidad: v.localidad,
        observaciones: v.observaciones,
        anulado: v.anulado,
        empresa_lote: v.empresa_lote,
        orden: v.orden,
      };
      if (creado) {
        const res = await comprobantesApi.updateComprobante(
          modulo,
          v.tipo,
          creado.comprobante,
          v.persona,
          empresa,
          payload,
        );
        setCreado(prev => ({ ...prev, ...(res.data.resultado || payload) }));
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Comprobante actualizado' });
      } else {
        const res = await comprobantesApi.createComprobante({
          modulo,
          tipo: v.tipo,
          letra: v.letra,
          punto: v.punto,
          comprobante: v.comprobante,
          persona: v.persona,
          empresa,
          ...payload,
        });
        const b = res.data.resultado;
        setCreado(b);
        Object.entries(separarNumero(b.comprobante)).forEach(([campo, valor]) => form.setValue(campo, valor));
        toast.current.show({
          severity: 'success',
          summary: 'OK',
          detail: 'Comprobante creado — ya podés cargar los impuestos',
        });
        setActiveTab(0);
      }
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  });

  function handleImpuestoSeleccionado(id) {
    const imp = impuestosCatalogo.find(i => i.id === id);
    setLineaImpuesto(prev => ({
      ...prev,
      impuesto: id,
      alicuota: imp?.alicuota ?? prev.alicuota,
      rubro: imp?.grupo ?? prev.rubro,
      calculo: imp?.calculo ?? prev.calculo,
    }));
  }

  async function guardarImpuestos(nuevaLista) {
    try {
      const res = await comprobantesApi.setImpuestosComprobante(
        modulo,
        form.getValues('tipo'),
        creado.comprobante,
        form.getValues('persona'),
        empresa,
        nuevaLista.map(l => ({
          impuesto: l.impuesto,
          rubro: l.rubro,
          alicuota: l.alicuota,
          importe: l.importe,
          calculo: l.calculo,
          imputacion: l.imputacion,
          columna: l.columna,
          fila: l.fila,
        })),
      );
      setImpuestosList(nuevaLista);
      setCreado(prev => ({ ...prev, ...res.data.resultado }));
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'No se pudo actualizar los impuestos';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    }
  }

  function handleAgregarImpuesto() {
    if (!lineaImpuesto.impuesto) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Elegí un impuesto' });
      return;
    }
    guardarImpuestos([...impuestosList, { ...lineaImpuesto }]);
    setLineaImpuesto(EMPTY_LINEA_IMPUESTO);
  }

  function handleEliminarImpuesto(idx) {
    guardarImpuestos(impuestosList.filter((_, i) => i !== idx));
  }

  async function guardarItems(nuevaLista) {
    try {
      await comprobantesApi.setItemsComprobante(
        modulo,
        form.getValues('tipo'),
        creado.comprobante,
        form.getValues('persona'),
        empresa,
        nuevaLista.map(l => ({
          item: l.item,
          cantidad: l.cantidad,
          precio: l.precio,
          ivainc: l.ivainc,
          importe: l.importe,
          alicuota: l.alicuota,
          iva: l.iva,
          interno: l.interno,
        })),
      );
      setItemsList(nuevaLista);
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'No se pudo actualizar los ítems';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    }
  }

  function handleAgregarItem() {
    if (!lineaItem.item) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Elegí un ítem' });
      return;
    }
    guardarItems([...itemsList, { ...lineaItem }]);
    setLineaItem(EMPTY_LINEA_ITEM);
  }

  function handleEliminarItem(idx) {
    guardarItems(itemsList.filter((_, i) => i !== idx));
  }

  const personaOptions = personas.map(p => ({ label: `${p.id} — ${p.razon_social}`, value: p.id }));
  const tipoOptions = tiposComprobante.map(t => ({ label: `${t.id} - ${t.descripcion ?? ''}`, value: t.id }));
  const letrasCatalogo = letrasDelTipo.map(l => l.letra?.trim()).filter(Boolean);
  // Se suma la letra actual: la de la ficha o la de un comprobante viejo puede no estar en el catálogo.
  const letraOptions = [
    ...new Set([...(letrasCatalogo.length ? letrasCatalogo : LETRAS_HABITUALES), ...(letra ? [letra] : [])]),
  ].map(l => ({ label: l, value: l }));
  const puntoOptions = puntosVenta.map(p => ({ label: `${p.punto} - ${p.nombre ?? ''}`, value: p.punto }));
  const periodoOptions = periodos.map(p => ({ label: p.periodo, value: p.periodo }));
  const condicionVentaOptions = condicionesVenta.map(c => ({ label: c.descripcion, value: c.id }));
  const monedaOptions = monedas.map(m => ({ label: `${m.id} - ${m.nombre ?? ''}`, value: m.id }));
  const impuestoOptions = impuestosCatalogo.map(i => ({ label: `${i.id} - ${i.nombre ?? ''}`, value: i.id }));
  const impuestoDescripcion = id => impuestosCatalogo.find(i => i.id === id)?.nombre ?? id;
  const itemOptions = itemsCatalogo.map(i => ({ label: `${i.id} - ${i.descripcion ?? ''}`, value: i.id }));
  const itemDescripcion = id => itemsCatalogo.find(i => i.id === id)?.descripcion ?? id;

  const identityLocked = !!creado; // Tipo/Letra/Punto/Número son inmutables una vez creado el comprobante

  const dialogFooter = (
    <div className="dialog-footer-btns mt-2">
      <Button label="Cerrar" icon="fa-solid fa-xmark" className="p-button-text" onClick={onHide} disabled={saving} />
      <Button label="Guardar" icon="fa-solid fa-check" onClick={handleGuardar} loading={saving} />
    </div>
  );

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      header={
        editandoExistente
          ? `Comprobante N° ${comprobanteRef?.comprobante}`
          : `Nuevo comprobante de ${modulo === 'VENTA' ? 'venta' : 'compra'}`
      }
      footer={dialogFooter}
      style={{ width: '1080px' }}
      modal
      draggable={false}
      resizable={false}
    >
      {cargando ? (
        <p>Cargando comprobante...</p>
      ) : (
        <FormProvider {...form}>
          <form className="comprobante-persona-row form-grid" onSubmit={handleGuardar}>
            <CampoSelect
              name="persona"
              label={etiqueta}
              required
              full
              options={personaOptions}
              filter
              showClear
              placeholder={`Seleccionar ${etiqueta.toLowerCase()}`}
              disabled={identityLocked}
              alCambiar={handlePersonaChange}
            />
            <div className="form-row-12 comprobante-id-row">
              <CampoSelect
                name="tipo"
                label="Tipo"
                required
                span={3}
                options={tipoOptions}
                filter
                showClear
                placeholder={null}
                disabled={identityLocked}
                alCambiar={() => form.setValue('letra', '')}
              />
              <CampoSelect
                name="letra"
                label="Letra"
                required
                span={2}
                options={letraOptions}
                showClear
                placeholder={null}
                disabled={identityLocked}
              />
              {/* En compras el punto es del proveedor: se escribe. En ventas se elige, si hay puntos cargados. */}
              {modulo === 'VENTA' && puntoOptions.length > 0 && !identityLocked ? (
                <CampoSelect
                  name="punto"
                  label="Punto"
                  required
                  span={2}
                  options={puntoOptions}
                  filter
                  showClear
                  placeholder={null}
                />
              ) : (
                <CampoTexto name="punto" label="Punto" required span={2} maxLength={5} disabled={identityLocked} />
              )}
              <CampoTexto name="comprobante" label="Número" required span={2} maxLength={8} disabled={identityLocked} />
              <CampoFecha name="fecha" label="Fecha" required span={3} showButtonBar={false} />
              <CampoSelect name="periodo" label="Período" span={2} options={periodoOptions} placeholder={null} />
            </div>
          </form>

          <TabView className="iva-tabs" activeIndex={activeTab} onTabChange={e => setActiveTab(e.index)}>
            <TabPanel header="Importes">
              {!creado ? (
                <div className="tab-empty-msg">
                  <i className="fa-solid fa-circle-info" />
                  <span>Guardá la identidad del comprobante (arriba) para poder cargar los impuestos.</span>
                </div>
              ) : (
                <div className="sub-tab">
                  <div className="sub-form">
                    <div className="form-grid">
                      <div className="form-field">
                        <label>Impuesto</label>
                        <Dropdown
                          value={lineaImpuesto.impuesto}
                          options={impuestoOptions}
                          filter
                          showClear
                          onChange={e => handleImpuestoSeleccionado(e.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label>Alícuota</label>
                        <InputNumber
                          value={lineaImpuesto.alicuota}
                          suffix="%"
                          minFractionDigits={0}
                          maxFractionDigits={2}
                          onValueChange={e => setLineaImpuesto(prev => ({ ...prev, alicuota: e.value }))}
                        />
                      </div>
                      <div className="form-field">
                        <label>Importe</label>
                        <InputNumber
                          value={lineaImpuesto.importe}
                          mode="decimal"
                          minFractionDigits={2}
                          maxFractionDigits={2}
                          onValueChange={e => setLineaImpuesto(prev => ({ ...prev, importe: e.value }))}
                        />
                      </div>
                      <div className="form-field">
                        <label>Imputación</label>
                        <InputText
                          value={lineaImpuesto.imputacion}
                          onChange={e => setLineaImpuesto(prev => ({ ...prev, imputacion: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="sub-form-actions">
                      <Button label="Agregar" icon="fa-solid fa-plus" size="small" onClick={handleAgregarImpuesto} />
                    </div>
                  </div>
                  <DataTable
                    value={impuestosList}
                    size="small"
                    stripedRows
                    emptyMessage="El comprobante todavía no tiene impuestos cargados"
                  >
                    <Column body={l => impuestoDescripcion(l.impuesto)} header="Impuesto" />
                    <Column
                      body={l => (l.alicuota != null ? `${l.alicuota}%` : '—')}
                      header="Alícuota"
                      style={{ width: '100px' }}
                    />
                    <Column body={l => money(l.importe)} header="Importe" style={{ width: '120px' }} />
                    <Column field="imputacion" header="Imputación" style={{ width: '160px' }} />
                    <Column
                      body={(row, { rowIndex }) => (
                        <div className="acciones-col">
                          <Button
                            icon="fa-solid fa-trash"
                            className="p-button-text p-button-sm p-button-danger"
                            onClick={() => handleEliminarImpuesto(rowIndex)}
                          />
                        </div>
                      )}
                      header="Acciones"
                      alignHeader="center"
                      style={{ width: '80px', textAlign: 'center' }}
                    />
                  </DataTable>
                  <div className="comprobante-totales">
                    <div className="total-row">
                      <span>Neto</span>
                      <span>{money(creado.neto)}</span>
                    </div>
                    <div className="total-row">
                      <span>Exento</span>
                      <span>{money(creado.exento)}</span>
                    </div>
                    <div className="total-row">
                      <span>No Gravado</span>
                      <span>{money(creado.nogravado)}</span>
                    </div>
                    <div className="total-row">
                      <span>IVA</span>
                      <span>{money(creado.iva)}</span>
                    </div>
                    <div className="total-row total-row--main">
                      <span>Total</span>
                      <span>{money(creado.total ?? creado.subtotal)}</span>
                    </div>
                  </div>
                </div>
              )}
            </TabPanel>

            <TabPanel header="Datos">
              <div className="form-grid">
                <CampoFecha name="servicio_desde" label="Servicio Desde" showButtonBar={false} />
                <CampoFecha name="servicio_hasta" label="Servicio Hasta" showButtonBar={false} />
                <CampoTexto name="numero_hasta" label="Número Hasta" />
                <CampoTexto name="numero_aux" label="Número Aux." />
                <CampoSelect name="moneda" label="Moneda" options={monedaOptions} filter showClear placeholder={null} />
                <CampoNumero name="cotizacion" label="Cotización" minFractionDigits={2} maxFractionDigits={4} />
                <CampoSelect name="concepto" label="Concepto" options={CONCEPTO_OPTIONS} showClear placeholder={null} />
                <CampoTexto name="rubro" label="Rubro" />
                <CampoTexto name="provincia" label="Provincia" />
                <CampoSelect
                  name="condicion_venta"
                  label="Condición de Venta"
                  options={condicionVentaOptions}
                  filter
                  showClear
                  placeholder={null}
                />
                <CampoNumero
                  name="prorrateo"
                  label="Prorrateo"
                  suffix="%"
                  minFractionDigits={0}
                  maxFractionDigits={2}
                />
                <CampoTexto name="empresa_lote" label="Empresa Lote" />
                <div className="form-field form-field--full mt-1!">
                  <label className="form-seccion">
                    Datos de {etiqueta.toLowerCase()} (pueden diferir del maestro para este comprobante)
                  </label>
                </div>
                <CampoTexto name="razon_social" label="Razón Social" full />
                <CampoTexto name="tipo_documento" label="Tipo Documento" />
                <CampoTexto name="numero_documento" label="Número Documento" />
                <CampoTexto name="condicion_iva" label="Condición IVA" />
                <CampoTexto name="numero_ib" label="Número IB" />
                <CampoTexto name="localidad" label="Localidad" full />
                <div className="form-row-12">
                  <CampoTexto name="orden" label="Orden" type="number" span={8} />
                  <CampoCheckbox name="anulado" label="Anulado" span={4} />
                </div>
              </div>
            </TabPanel>

            <TabPanel header="Items">
              {!creado ? (
                <div className="tab-empty-msg">
                  <i className="fa-solid fa-circle-info" />
                  <span>Guardá la identidad del comprobante (arriba) para poder cargar los ítems.</span>
                </div>
              ) : (
                <div className="sub-tab">
                  <div className="sub-form">
                    <div className="form-grid">
                      <div className="form-field">
                        <label>Ítem</label>
                        <Dropdown
                          value={lineaItem.item}
                          options={itemOptions}
                          filter
                          showClear
                          onChange={e => setLineaItem(prev => ({ ...prev, item: e.value }))}
                        />
                      </div>
                      <div className="form-field">
                        <label>Cantidad</label>
                        <InputNumber
                          value={lineaItem.cantidad}
                          minFractionDigits={0}
                          maxFractionDigits={2}
                          onValueChange={e => setLineaItem(prev => ({ ...prev, cantidad: e.value }))}
                        />
                      </div>
                      <div className="form-field">
                        <label>Precio</label>
                        <InputNumber
                          value={lineaItem.precio}
                          mode="decimal"
                          minFractionDigits={2}
                          maxFractionDigits={2}
                          onValueChange={e => setLineaItem(prev => ({ ...prev, precio: e.value }))}
                        />
                      </div>
                      <div className="form-field">
                        <label>Importe</label>
                        <InputNumber
                          value={lineaItem.importe}
                          mode="decimal"
                          minFractionDigits={2}
                          maxFractionDigits={2}
                          onValueChange={e => setLineaItem(prev => ({ ...prev, importe: e.value }))}
                        />
                      </div>
                      <div className="form-row-12">
                        <div className="form-field col-span-4!">
                          <label>Alícuota</label>
                          <InputNumber
                            value={lineaItem.alicuota}
                            suffix="%"
                            minFractionDigits={0}
                            maxFractionDigits={2}
                            onValueChange={e => setLineaItem(prev => ({ ...prev, alicuota: e.value }))}
                          />
                        </div>
                        <div className="form-field col-span-4!">
                          <label>IVA</label>
                          <InputNumber
                            value={lineaItem.iva}
                            mode="decimal"
                            minFractionDigits={2}
                            maxFractionDigits={2}
                            onValueChange={e => setLineaItem(prev => ({ ...prev, iva: e.value }))}
                          />
                        </div>
                        <div className="form-field form-field--checkbox col-span-4!">
                          <Checkbox
                            inputId="ivainc"
                            checked={!!lineaItem.ivainc}
                            onChange={e => setLineaItem(prev => ({ ...prev, ivainc: e.checked }))}
                          />
                          <label htmlFor="ivainc">IVA incluido</label>
                        </div>
                      </div>
                    </div>
                    <div className="sub-form-actions">
                      <Button label="Agregar" icon="fa-solid fa-plus" size="small" onClick={handleAgregarItem} />
                    </div>
                  </div>
                  <DataTable
                    value={itemsList}
                    size="small"
                    stripedRows
                    emptyMessage="El comprobante todavía no tiene ítems cargados"
                  >
                    <Column body={l => itemDescripcion(l.item)} header="Ítem" />
                    <Column field="cantidad" header="Cantidad" style={{ width: '90px' }} />
                    <Column body={l => money(l.precio)} header="Precio" style={{ width: '110px' }} />
                    <Column body={l => money(l.importe)} header="Importe" style={{ width: '110px' }} />
                    <Column
                      body={(row, { rowIndex }) => (
                        <div className="acciones-col">
                          <Button
                            icon="fa-solid fa-trash"
                            className="p-button-text p-button-sm p-button-danger"
                            onClick={() => handleEliminarItem(rowIndex)}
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

            <TabPanel header="Observaciones">
              <div className="form-grid">
                <CampoTextarea name="observaciones" full rows={10} autoResize={false} />
              </div>
            </TabPanel>
          </TabView>
        </FormProvider>
      )}
    </Dialog>
  );
}
