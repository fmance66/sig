import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Checkbox } from 'primereact/checkbox';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import { TabView, TabPanel } from 'primereact/tabview';
import SucursalesTab from './SucursalesTab';
import MailTab from './MailTab';
import LogoEmpresaField from './LogoEmpresaField';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/empresas';
import { useEmpresas, useInvalidarEmpresas, useMostrarEnInicio } from '../../api/empresas';
import BotonVolver from '../../components/BotonVolver';
import './EmpresasPage.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { avisarErrores, requerido } from '../../utils/esquemas';
import { CampoCheckbox, CampoTexto } from '../../components/form/Campos';
import { useRecordado } from '../../utils/useRecordado';
import { contarFiltradas } from '../../utils/contarFiltradas';

const EMPTY_FORM = {
  razon_social: '',
  nombre_comercial: '',
  cuit: '',
  condicion_iva: '',
  actividad: '',
  direccion: '',
  localidad: '',
  provincia: '',
  cpa: '',
  zona: '',
  telefono: '',
  email: '',
  webpage: '',
  observaciones: '',
  orden: '',
  mostrar_inicio: true,
  mail_address: '',
  mail_account: '',
  mail_username: '',
  mail_password: '',
  smtp_host: '',
  smtp_port: '',
};

const SIN_REGISTROS = [];

const esquemaForm = z.looseObject({
  razon_social: requerido('La razón social es requerida'),
});

const CAMPOS_BUSQUEDA = ['cuit', 'razon_social', 'nombre_comercial', 'telefono'];

export default function EmpresasPage() {
  const { data: empresas = SIN_REGISTROS, isLoading: loading } = useEmpresas({
    errorMessage: 'No se pudieron cargar las empresas',
  });
  const invalidar = useInvalidarEmpresas();
  const mostrarEnInicio = useMostrarEnInicio();
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const form = useForm({ resolver: zodResolver(esquemaForm), defaultValues: EMPTY_FORM });
  const valores = useWatch({ control: form.control });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const toast = useNotificar();

  function openNew() {
    form.reset(EMPTY_FORM);
    setEditMode(false);
    setActiveTab(0);
    setDialogVisible(true);
  }

  function openEdit(empresa) {
    form.reset({
      id: empresa.id ?? '',
      razon_social: empresa.razon_social ?? '',
      nombre_comercial: empresa.nombre_comercial ?? '',
      cuit: empresa.cuit ?? '',
      condicion_iva: empresa.condicion_iva ?? '',
      actividad: empresa.actividad ?? '',
      direccion: empresa.direccion ?? '',
      localidad: empresa.localidad ?? '',
      provincia: empresa.provincia ?? '',
      cpa: empresa.cpa ?? '',
      zona: empresa.zona ?? '',
      telefono: empresa.telefono ?? '',
      email: empresa.email ?? '',
      webpage: empresa.webpage ?? '',
      observaciones: empresa.observaciones ?? '',
      orden: empresa.orden ?? '',
      mostrar_inicio: empresa.mostrar_inicio ?? true,
      mail_address: empresa.mail_address ?? '',
      mail_account: empresa.mail_account ?? '',
      mail_username: empresa.mail_username ?? '',
      mail_password: empresa.mail_password ?? '',
      smtp_host: empresa.smtp_host ?? '',
      smtp_port: empresa.smtp_port ?? '',
    });
    setEditMode(true);
    setActiveTab(0);
    setDialogVisible(true);
  }

  function handleChange(e) {
    form.setValue(e.target.name, e.target.value);
  }

  const handleSave = form.handleSubmit(async valores => {
    setSaving(true);
    try {
      if (editMode) {
        // La API no devuelve la clave de mail: vacía significa "sin cambios", no borrarla.
        const { mail_password, ...datos } = valores;
        await api.updateEmpresa(valores.id, mail_password ? valores : datos);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Empresa actualizada' });
      } else {
        await api.createEmpresa(valores);
        toast.current.show({ severity: 'success', summary: 'OK', detail: 'Empresa creada' });
      }
      setDialogVisible(false);
      invalidar();
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al guardar';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setSaving(false);
    }
  }, avisarErrores(toast));

  function handleDelete(empresa) {
    confirmDialog({
      message: `¿Está seguro de eliminar "${empresa.razon_social}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteEmpresa(empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Empresa eliminada' });
          invalidar();
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar la empresa' });
        }
      },
    });
  }

  const tableHeader = (
    <div className="table-toolbar my-2">
      <BuscadorTabla value={globalFilter} onChange={setGlobalFilter} />
      <Button label="Agregar empresa" icon="fa-solid fa-plus" onClick={openNew} size="small" />
    </div>
  );

  const hasPaginator = empresas.length > 10;
  const totalRegistros = (
    <span className="total-registros">Total: {contarFiltradas(empresas, globalFilter, CAMPOS_BUSQUEDA)} registros</span>
  );
  const tableFooter =
    !hasPaginator && empresas.length > 0 ? <div className="table-footer-right">{totalRegistros}</div> : null;

  const inicioTemplate = row => (
    <Checkbox
      checked={row.mostrar_inicio}
      aria-label={`Mostrar ${row.razon_social} en Inicio`}
      onChange={e =>
        mostrarEnInicio.mutate(
          { id: row.id, mostrar: e.checked },
          {
            onError: () =>
              toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo guardar el cambio' }),
          },
        )
      }
    />
  );

  const accionesTemplate = row => (
    <div className="acciones-col">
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

  const dialogFooter = (
    <div className="dialog-footer-btns mt-2">
      <Button
        label="Cancelar"
        icon="fa-solid fa-xmark"
        className="p-button-text"
        onClick={() => setDialogVisible(false)}
        disabled={saving}
      />
      <Button label="Aceptar" icon="fa-solid fa-check" onClick={handleSave} loading={saving} />
    </div>
  );

  return (
    <FormProvider {...form}>
      <div className="page-empresas">
        <div className="page-header-row">
          <BotonVolver />
          <h2 className="page-title">
            <i className="fa-solid fa-building" /> Empresas
          </h2>
        </div>

        <DataTable
          value={empresas}
          loading={loading}
          paginator={hasPaginator}
          rows={10}
          rowsPerPageOptions={[10, 15, 25, 50]}
          paginatorRight={totalRegistros}
          globalFilter={globalFilter}
          globalFilterFields={CAMPOS_BUSQUEDA}
          header={tableHeader}
          footer={tableFooter}
          emptyMessage="No hay empresas registradas"
          size="small"
          stripedRows
          removableSort
        >
          <Column field="cuit" header="CUIT" sortable style={{ width: '160px' }} />
          <Column field="razon_social" header="Razón Social" sortable />
          <Column field="nombre_comercial" header="Nombre Comercial" sortable />
          <Column field="telefono" header="Teléfono" sortable style={{ width: '150px' }} />
          <Column
            body={inicioTemplate}
            header="Mostrar en Inicio"
            sortable
            sortField="mostrar_inicio"
            alignHeader="center"
            style={{ width: '150px', textAlign: 'center' }}
          />
          <Column
            body={accionesTemplate}
            header="Acciones"
            alignHeader="center"
            style={{ width: '100px', textAlign: 'center' }}
          />
        </DataTable>

        <Dialog
          visible={dialogVisible}
          onHide={() => setDialogVisible(false)}
          header={editMode ? 'Modificar empresa' : 'Agregar empresa'}
          footer={dialogFooter}
          style={{ width: '850px' }}
          modal
          draggable={false}
          resizable={false}
        >
          <TabView activeIndex={activeTab} onTabChange={e => setActiveTab(e.index)} className="empresa-tabs">
            <TabPanel header="Empresa">
              <LogoEmpresaField key={valores.id ?? 'new'} empresaId={editMode ? valores.id : null} toast={toast} />
              <div className="form-grid">
                <CampoTexto name="razon_social" label="Razón Social" required full />
                <CampoTexto name="nombre_comercial" label="Nombre Comercial" />
                <CampoTexto name="cuit" label="CUIT" placeholder="30-00000000-0" />
                <CampoTexto name="condicion_iva" label="Condición IVA" />
                <CampoTexto name="telefono" label="Teléfono" />
                <CampoTexto name="direccion" label="Dirección" full />
                <CampoTexto name="localidad" label="Localidad" />
                <CampoTexto name="provincia" label="Provincia" />
                <CampoTexto name="cpa" label="Código Postal" />
                <CampoTexto name="email" label="Email" />
                <CampoTexto name="webpage" label="Página Web" placeholder="https://..." />
                <CampoTexto name="actividad" label="Actividad" />
                <CampoTexto name="orden" label="Orden" type="number" />
                <CampoCheckbox name="mostrar_inicio" label="Mostrar en Inicio" />
                <CampoTexto name="observaciones" label="Observaciones" full />
              </div>
            </TabPanel>

            <TabPanel header="Sucursales">
              <SucursalesTab empresaId={editMode ? valores.id : null} toast={toast} />
            </TabPanel>

            <TabPanel header="E-mail">
              <MailTab form={form} onChange={handleChange} />
            </TabPanel>
          </TabView>
        </Dialog>
      </div>
    </FormProvider>
  );
}
