import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import { useCuentas, useEliminarCuenta, useInvalidarCuentas } from '../../api/cuentas';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import CuentaDialog from './CuentaDialog';
import './contabilidad.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { useRecordado } from '../../utils/useRecordado';
import { contarFiltradas } from '../../utils/contarFiltradas';
import { ordenarNumeros } from '../../utils/ordenarNumeros';

const SIN_CUENTAS = [];
const SI_NO = v => (v ? 'Sí' : 'No');

const CAMPOS_BUSQUEDA = ['id', 'descripcion'];

export default function ListadoCuentasPage() {
  const { empresa } = useEmpresa();
  const { data: cuentas = SIN_CUENTAS, isLoading } = useCuentas(empresa?.id);
  const eliminar = useEliminarCuenta(empresa?.id);
  const invalidarCuentas = useInvalidarCuentas();
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [cuentaEditando, setCuentaEditando] = useState(null);
  const toast = useNotificar();

  function openNew() {
    setCuentaEditando(null);
    setDialogVisible(true);
  }

  function openEdit(row) {
    setCuentaEditando(row);
    setDialogVisible(true);
  }

  function handleSaved() {
    setDialogVisible(false);
    invalidarCuentas(empresa.id);
  }

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar la cuenta "${row.descripcion || row.id}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: () =>
        eliminar.mutate(row.id, {
          onSuccess: () => toast.current.show({ severity: 'success', summary: 'OK', detail: 'Cuenta eliminada' }),
          onError: err => {
            const msg = err.response?.data?.mensaje || 'No se pudo eliminar';
            toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
          },
        }),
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
      <BuscadorTabla value={globalFilter} onChange={setGlobalFilter} />
      <Button label="Agregar cuenta" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = cuentas.length > 10;
  const totalRegistros = (
    <span className="total-registros">Total: {contarFiltradas(cuentas, globalFilter, CAMPOS_BUSQUEDA)} registros</span>
  );

  return (
    <div className="page-contabilidad">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-list" /> Listado de Cuentas
        </h2>
      </div>

      <DataTable
        value={cuentas}
        loading={isLoading}
        paginator={hasPaginator}
        rows={15}
        rowsPerPageOptions={[15, 25, 50, 100]}
        paginatorRight={totalRegistros}
        globalFilter={globalFilter}
        globalFilterFields={CAMPOS_BUSQUEDA}
        header={tableHeader}
        emptyMessage="No hay cuentas registradas"
        size="small"
        stripedRows
        removableSort
      >
        <Column field="id" header="Cuenta" sortable style={{ width: '140px' }} />
        <Column field="descripcion" header="Descripción" sortable />
        <Column field="saldo" header="Saldo" sortable style={{ width: '90px' }} />
        <Column field="naturaleza" header="Naturaleza" sortable style={{ width: '120px' }} />
        <Column
          field="imputable"
          header="Imputable"
          sortable
          style={{ width: '100px' }}
          body={row => SI_NO(row.imputable)}
        />
        <Column
          field="monetaria"
          header="Monetaria"
          sortable
          style={{ width: '100px' }}
          body={row => SI_NO(row.monetaria)}
        />
        <Column field="id_padre" header="Cuenta Padre" sortable style={{ width: '130px' }} />
        <Column sortFunction={ordenarNumeros} field="orden" header="Orden" sortable style={{ width: '90px' }} />
        <Column
          body={accionesTemplate}
          header="Acciones"
          alignHeader="center"
          style={{ width: '100px', textAlign: 'center' }}
        />
      </DataTable>

      <CuentaDialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        onSaved={handleSaved}
        empresa={empresa?.id}
        cuenta={cuentaEditando}
        cuentas={cuentas}
        toast={toast}
      />
    </div>
  );
}
