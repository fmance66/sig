import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { TabView, TabPanel } from 'primereact/tabview';
import { confirmDialog } from 'primereact/confirmdialog';
import { useEmpresa } from '../../../context/EmpresaContext';
import { useCatalogo } from '../../../api/catalogo';
import { useEmpleados } from '../../../api/empleados';
import * as api from '../../../api/novedades';
import { toIsoDate } from '../../../utils/dates';
import BotonVolver from '../../../components/BotonVolver';
import { useNotificar } from '../../../context/NotificacionesContext';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CampoFecha, CampoSelect, CampoTexto } from '../../../components/form/Campos';

const EMPTY_FORM = { tipo_novedad: null, fecha: null, empleado: null, value: '' };

const SIN_EMPLEADOS = [];

const SIN_CATALOGO = [];

const esquemaForm = z.looseObject({});

export default function NovedadesSecuencialesPage() {
  const { empresa } = useEmpresa();
  const [activeTab, setActiveTab] = useState(0);
  const { data: empleados = SIN_EMPLEADOS } = useEmpleados(empresa?.id, 'activo');
  const { data: tipos = SIN_CATALOGO } = useCatalogo('/tipos-novedad', { errorMessage: null });
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const valores = useWatch({ control: form.control });
  const [filas, setFilas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    form.reset(EMPTY_FORM);
    setFilas([]);
  }, [empresa?.id]);

  function handleTabChange(e) {
    setActiveTab(e.index);
    form.reset(EMPTY_FORM);
    setFilas([]);
  }

  async function recargar(base) {
    setLoading(true);
    try {
      const res = await api.getNovedadesList({ ...base, empresa: empresa?.id });
      setFilas(res.data.resultado);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo recargar el listado' });
    } finally {
      setLoading(false);
    }
  }

  async function handleAgregar() {
    if (!valores.tipo_novedad || !valores.fecha || !valores.empleado) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Novedad, fecha y empleado son requeridos' });
      return;
    }
    setSaving(true);
    try {
      const fecha = toIsoDate(valores.fecha);
      await api.createNovedad({
        empleado: valores.empleado,
        tipo_novedad: valores.tipo_novedad,
        fecha,
        value: valores.value,
      });
      toast.current.show({ severity: 'success', summary: 'OK', detail: 'Novedad agregada' });
      if (activeTab === 0) {
        form.setValue('empleado', null);
        form.setValue('value', '');
        await recargar({ tipoNovedad: valores.tipo_novedad, fecha });
      } else {
        form.setValue('fecha', null);
        form.setValue('value', '');
        await recargar({ tipoNovedad: valores.tipo_novedad, empleado: valores.empleado });
      }
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar la novedad "${row.tipo_novedad}" de "${row.apellido}, ${row.nombre}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteNovedad(row.empleado, row.tipo_novedad, toIsoDate(row.fecha));
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Novedad eliminada' });
          if (activeTab === 0) recargar({ tipoNovedad: valores.tipo_novedad, fecha: toIsoDate(valores.fecha) });
          else recargar({ tipoNovedad: valores.tipo_novedad, empleado: valores.empleado });
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
        }
      },
    });
  }

  const empleadoOptions = empleados.map(e => ({ label: `${e.legajo} - ${e.apellido}, ${e.nombre}`, value: e.id }));
  const tipoOptions = tipos.map(t => ({ label: `${t.id} - ${t.descripcion ?? ''}`, value: t.id }));

  const nombreTemplate = row => `${row.apellido ?? ''}${row.apellido && row.nombre ? ', ' : ''}${row.nombre ?? ''}`;
  const fechaTemplate = row => (row.fecha ? new Date(row.fecha).toLocaleDateString('es-AR') : '—');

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

  function renderForm() {
    return (
      <div className="filtros-toolbar">
        <CampoSelect
          name="tipo_novedad"
          label="Novedad"
          required
          options={tipoOptions}
          placeholder="Seleccionar"
          filter
          showClear
          style={{ width: '220px' }}
        />
        <CampoFecha name="fecha" label="Fecha" required dateFormat="dd/mm/yy" showIcon showButtonBar={false} />
        <CampoSelect
          name="empleado"
          label="Empleado"
          required
          options={empleadoOptions}
          placeholder="Seleccionar"
          filter
          showClear
          style={{ width: '260px' }}
        />
        <CampoTexto
          name="value"
          label="Valor"
          onKeyDown={e => {
            if (e.key === 'Enter') handleAgregar();
          }}
        />
        <Button label="Agregar" icon="fa-solid fa-plus" size="small" onClick={handleAgregar} loading={saving} />
      </div>
    );
  }

  function renderGrid() {
    return (
      <DataTable
        removableSort
        value={filas}
        loading={loading}
        size="small"
        stripedRows
        emptyMessage="Completá los datos y agregá la primera novedad"
      >
        <Column sortable field="tipo_novedad" header="Novedad" style={{ width: '140px' }} />
        <Column sortable field="tipo_novedad_desc" header="Descripción" />
        <Column sortable sortField="fecha" body={fechaTemplate} header="Fecha" style={{ width: '110px' }} />
        <Column sortable field="legajo" header="Legajo" style={{ width: '90px' }} />
        <Column sortable sortField="apellido" body={nombreTemplate} header="Apellido y Nombre" />
        <Column sortable field="value" header="Valor" style={{ width: '120px' }} />
        <Column
          body={accionesTemplate}
          header="Acciones"
          alignHeader="center"
          style={{ width: '70px', textAlign: 'center' }}
        />
      </DataTable>
    );
  }

  return (
    <FormProvider {...form}>
      <div className="page-novedades">
        <div className="page-header-row">
          <BotonVolver />
          <h2 className="page-title">
            <i className="fa-solid fa-list-check" /> Novedades Secuenciales
          </h2>
        </div>

        <TabView activeIndex={activeTab} onTabChange={handleTabChange}>
          <TabPanel header="Novedades por Empleado">
            {renderForm()}
            {renderGrid()}
          </TabPanel>
          <TabPanel header="Novedades por Fecha">
            {renderForm()}
            {renderGrid()}
          </TabPanel>
        </TabView>
      </div>
    </FormProvider>
  );
}
