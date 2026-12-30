import { useState, Fragment } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { confirmDialog } from 'primereact/confirmdialog';
import { TabView, TabPanel } from 'primereact/tabview';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { requerido } from '../../utils/esquemas';
import BuscadorTabla from '../../components/BuscadorTabla';
import BotonVolver from '../../components/BotonVolver';
import { CampoCheckbox, CampoFecha, CampoSelect, CampoTextarea, CampoTexto } from '../../components/form/Campos';
import { useCatalogo, useGuardarCatalogo, useEliminarCatalogo } from '../../api/catalogo';
import './CatalogoPage.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { ordenarNumeros } from '../../utils/ordenarNumeros';
import { useRecordado } from '../../utils/useRecordado';
import { contarFiltradas } from '../../utils/contarFiltradas';

const SIN_REGISTROS = [];

function emptyForm(fields) {
  const form = { id: '' };
  fields.forEach(f => {
    if (f.type === 'select' || f.type === 'date') form[f.name] = null;
    else if (f.type === 'checkbox') form[f.name] = f.default ?? false;
    else form[f.name] = '';
  });
  return form;
}

function emptyValue(f) {
  if (f.type === 'select' || f.type === 'date') return null;
  if (f.type === 'checkbox') return false;
  return '';
}

function toDateInput(val) {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

function serializeForm(form, fields) {
  const out = { ...form };
  fields.forEach(f => {
    if (f.type === 'date' && out[f.name] instanceof Date) {
      const d = out[f.name];
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      out[f.name] = `${d.getFullYear()}-${mm}-${dd}`;
    }
  });
  return out;
}

// El código puede venir numérico al editar: se valida como texto no vacío.
function esquemaCatalogo(fields) {
  const forma = { id: requerido('El código es requerido') };
  fields.filter(f => f.required).forEach(f => (forma[f.name] = requerido(`${f.label} es requerido/a`)));
  return z.looseObject(forma);
}

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function CatalogoPage({
  title,
  icon,
  basePath,
  entityLabel,
  columns,
  fields,
  dialogWidth = '600px',
  filterFields = ['id', 'descripcion'],
  idLabel = 'Código',
  idFirst = true,
  idSpan = null,
  deleteLabelField = 'descripcion',
  // Segunda pestaña del diálogo: { titulo, contenido(id), campoCantidad }; id es null si el registro todavía no
  // se guardó. campoCantidad: columna del listado con la cantidad, que abre directo esa pestaña.
  pestana = null,
}) {
  const { data: registros = SIN_REGISTROS, isLoading } = useCatalogo(basePath, {
    errorMessage: `No se pudo cargar el listado de ${entityLabel}`,
  });
  const guardar = useGuardarCatalogo(basePath);
  const eliminar = useEliminarCatalogo(basePath);
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const form = useForm({ resolver: zodResolver(esquemaCatalogo(fields)), defaultValues: emptyForm(fields) });
  const toast = useNotificar();

  function openNew() {
    form.reset(emptyForm(fields));
    setEditMode(false);
    setActiveTab(0);
    setDialogVisible(true);
  }

  function openEdit(row, tab = 0) {
    const next = { id: row.id ?? '' };
    fields.forEach(f => {
      if (f.type === 'date') next[f.name] = toDateInput(row[f.name]);
      else next[f.name] = row[f.name] ?? emptyValue(f);
    });
    form.reset(next);
    setEditMode(true);
    setActiveTab(tab);
    setDialogVisible(true);
  }

  const handleSave = form.handleSubmit(
    values =>
      guardar.mutate(
        { id: editMode ? values.id : null, data: serializeForm(values, fields) },
        {
          onSuccess: () => {
            const accion = editMode ? 'actualizado/a' : 'creado/a';
            toast.current.show({ severity: 'success', summary: 'OK', detail: `${cap(entityLabel)} ${accion}` });
            setDialogVisible(false);
          },
          onError: err => {
            const msg = err.response?.data?.mensaje || 'Error al guardar';
            toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
          },
        },
      ),
    () => setActiveTab(0),
  );

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar "${row[deleteLabelField] || row.id}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: () =>
        eliminar.mutate(row.id, {
          onSuccess: () =>
            toast.current.show({ severity: 'success', summary: 'OK', detail: `${cap(entityLabel)} eliminado/a` }),
          onError: err => {
            const msg = err.response?.data?.mensaje || 'No se pudo eliminar';
            toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
          },
        }),
    });
  }

  const tableHeader = (
    <div className="table-toolbar my-2">
      <BuscadorTabla value={globalFilter} onChange={setGlobalFilter} />
      <Button label={`Agregar ${entityLabel}`} icon="fa-solid fa-plus" onClick={openNew} size="small" />
    </div>
  );

  const hasPaginator = registros.length > 10;
  const totalRegistros = (
    <span className="total-registros">Total: {contarFiltradas(registros, globalFilter, filterFields)} registros</span>
  );
  const tableFooter =
    !hasPaginator && registros.length > 0 ? <div className="table-footer-right">{totalRegistros}</div> : null;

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

  function renderField(f) {
    const comunes = { name: f.name, label: f.label, full: f.full, span: f.span };
    if (f.type === 'checkbox') return <CampoCheckbox {...comunes} envuelto />;
    const props = { ...comunes, required: f.required };
    if (f.type === 'select') return <CampoSelect {...props} options={f.options} showClear />;
    if (f.type === 'date') return <CampoFecha {...props} />;
    if (f.type === 'textarea') return <CampoTextarea {...props} />;
    return <CampoTexto {...props} type={f.type === 'number' ? 'number' : 'text'} placeholder={f.placeholder} />;
  }

  const idField = <CampoTexto name="id" label={idLabel} required={!editMode} disabled={editMode} span={idSpan} />;

  const esNumero = campo => fields.some(f => f.name === campo && f.type === 'number');

  const formulario = (
    <form className="form-grid" onSubmit={handleSave}>
      {idSpan ? (
        <div className="form-row-12">
          {idFirst && idField}
          {fields[0] && renderField({ ...fields[0], span: 12 - idSpan })}
          {!idFirst && idField}
        </div>
      ) : (
        idFirst && idField
      )}
      {(idSpan ? fields.slice(1) : fields).map(f => (
        <Fragment key={f.name}>{renderField(f)}</Fragment>
      ))}
      {!idFirst && !idSpan && idField}
    </form>
  );

  // La pestaña extra guarda por su cuenta: ahí solo se cierra, salvo que haya cambios sin guardar en la primera.
  const { isDirty } = form.formState; // leído siempre: si no, react-hook-form no lo sigue
  const soloCerrar = activeTab > 0 && !isDirty;
  const dialogFooter = soloCerrar ? (
    <div className="dialog-footer-btns mt-2">
      <Button
        label="Cerrar"
        icon="fa-solid fa-xmark"
        className="p-button-text"
        onClick={() => setDialogVisible(false)}
      />
    </div>
  ) : (
    <div className="dialog-footer-btns mt-2">
      <Button
        label="Cancelar"
        icon="fa-solid fa-xmark"
        className="p-button-text"
        onClick={() => setDialogVisible(false)}
        disabled={guardar.isPending}
      />
      <Button label="Aceptar" icon="fa-solid fa-check" onClick={handleSave} loading={guardar.isPending} />
    </div>
  );

  return (
    <div className="page-catalogo">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="catalogo-page-title">
          <i className={icon} /> {title}
        </h2>
      </div>

      <DataTable
        value={registros}
        loading={isLoading}
        paginator={hasPaginator}
        rows={10}
        rowsPerPageOptions={[10, 15, 25, 50]}
        paginatorRight={totalRegistros}
        globalFilter={globalFilter}
        globalFilterFields={filterFields}
        header={tableHeader}
        footer={tableFooter}
        emptyMessage={`No hay registros de ${entityLabel}`}
        size="small"
        stripedRows
        removableSort
      >
        {columns.map(col => (
          <Column
            key={col.field}
            field={col.field}
            header={col.header}
            sortable
            sortFunction={esNumero(col.field) ? ordenarNumeros : undefined}
            style={col.style}
          />
        ))}
        {pestana?.campoCantidad && (
          <Column
            field={pestana.campoCantidad}
            header={pestana.titulo}
            sortable
            style={{ width: '140px' }}
            body={row => (
              <Button
                label={String(row[pestana.campoCantidad] ?? 0)}
                icon="fa-solid fa-list"
                className="p-button-text p-button-sm"
                tooltip={`Ver ${pestana.titulo.toLowerCase()}`}
                tooltipOptions={{ position: 'top' }}
                onClick={() => openEdit(row, 1)}
              />
            )}
          />
        )}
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
        header={editMode ? `Modificar ${entityLabel}` : `Agregar ${entityLabel}`}
        footer={dialogFooter}
        style={{ width: dialogWidth }}
        modal
        draggable={false}
        resizable={false}
      >
        <FormProvider {...form}>
          {pestana ? (
            <TabView activeIndex={activeTab} onTabChange={e => setActiveTab(e.index)}>
              <TabPanel header={cap(entityLabel)}>{formulario}</TabPanel>
              <TabPanel header={pestana.titulo}>{pestana.contenido(editMode ? form.getValues('id') : null)}</TabPanel>
            </TabView>
          ) : (
            formulario
          )}
        </FormProvider>
      </Dialog>
    </div>
  );
}
