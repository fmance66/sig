import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/ivaPersonas';
import { usePersonas, useInvalidarPersonas } from '../../api/ivaPersonas';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import PersonaDialog from './PersonaDialog';
import './iva.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { useRecordado } from '../../utils/useRecordado';
import { contarFiltradas } from '../../utils/contarFiltradas';

// Compartido por "Proveedor"/"Listado de Proveedores" (modulo COMPRA) y
// "Cliente"/"Listado de Clientes" (modulo VENTA) — mismo componente, textos
// derivados de `modulo`. Listas acotadas (~250 filas por empresa), filtro
// de texto client-side alcanza sin necesidad de filtro server-side.
const SIN_REGISTROS = [];

const CAMPOS_BUSQUEDA = ['id', 'razon_social', 'nombre_comercial', 'numero_documento'];

export default function ListadoPersonasPage({ modulo }) {
  const { empresa } = useEmpresa();
  const etiqueta = modulo === 'VENTA' ? 'Cliente' : 'Proveedor';
  const etiquetaPlural = modulo === 'VENTA' ? 'Clientes' : 'Proveedores';
  const icono = modulo === 'VENTA' ? 'fa-user-tie' : 'fa-truck-field';
  const { data: registros = SIN_REGISTROS, isLoading: loading } = usePersonas(modulo, empresa?.id, {
    errorMessage: `No se pudo cargar el listado de ${etiquetaPlural.toLowerCase()}`,
  });
  const invalidar = useInvalidarPersonas();
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editando, setEditando] = useState(null);
  const toast = useNotificar();

  function openNew() {
    setEditando(null);
    setDialogVisible(true);
  }

  function openEdit(row) {
    setEditando(row);
    setDialogVisible(true);
  }

  function handleSaved() {
    setDialogVisible(false);
    invalidar(empresa.id);
  }

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar ${modulo === 'VENTA' ? 'al cliente' : 'al proveedor'} "${row.razon_social}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deletePersona(modulo, row.id, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: `${etiqueta} eliminado` });
          invalidar(empresa.id);
        } catch (err) {
          const msg = err.response?.data?.mensaje || 'No se pudo eliminar';
          toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
        }
      },
    });
  }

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

  const tableHeader = (
    <div className="table-toolbar my-2">
      <BuscadorTabla
        value={globalFilter}
        onChange={setGlobalFilter}
        placeholder="Buscar por código, razón social o documento..."
      />
      <Button label={`Agregar ${etiqueta.toLowerCase()}`} icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = registros.length > 10;
  const totalRegistros = (
    <span className="total-registros">
      Total: {contarFiltradas(registros, globalFilter, CAMPOS_BUSQUEDA)} registros
    </span>
  );

  return (
    <div className="page-iva">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className={`fa-solid ${icono}`} /> {etiquetaPlural}
        </h2>
      </div>

      <DataTable
        value={registros}
        loading={loading}
        paginator={hasPaginator}
        rows={15}
        rowsPerPageOptions={[15, 25, 50, 100]}
        paginatorRight={totalRegistros}
        globalFilter={globalFilter}
        globalFilterFields={CAMPOS_BUSQUEDA}
        header={tableHeader}
        emptyMessage={`No hay ${etiquetaPlural.toLowerCase()} registrados`}
        size="small"
        stripedRows
        removableSort
      >
        <Column field="id" header="Código" sortable style={{ width: '90px' }} />
        <Column field="razon_social" header="Razón Social" sortable />
        <Column field="tipo_documento" header="Tipo Doc." sortable style={{ width: '110px' }} />
        <Column field="numero_documento" header="Número Doc." sortable style={{ width: '140px' }} />
        <Column field="condicion_iva" header="Condición IVA" sortable style={{ width: '170px' }} />
        <Column
          body={accionesTemplate}
          header="Acciones"
          alignHeader="center"
          style={{ width: '100px', textAlign: 'center' }}
        />
      </DataTable>

      <PersonaDialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        onSaved={handleSaved}
        empresa={empresa?.id}
        modulo={modulo}
        persona={editando}
        toast={toast}
      />
    </div>
  );
}
