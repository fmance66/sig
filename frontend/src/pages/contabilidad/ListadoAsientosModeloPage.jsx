import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/asientoModelo';
import { useInvalidarModelosAsiento, useModelosAsiento } from '../../api/asientoModelo';
import { useCuentas } from '../../api/cuentas';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import AsientoModeloDialog from './AsientoModeloDialog';
import './contabilidad.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { useRecordado } from '../../utils/useRecordado';
import { contarFiltradas } from '../../utils/contarFiltradas';

const SIN_DATOS = [];

const CAMPOS_BUSQUEDA = ['id', 'descripcion'];

export default function ListadoAsientosModeloPage() {
  const { empresa } = useEmpresa();
  const { data: modelos = SIN_DATOS, isLoading: loading } = useModelosAsiento(empresa?.id, {
    errorMessage: 'No se pudo cargar el listado de asientos modelo',
  });
  const { data: cuentas = SIN_DATOS } = useCuentas(empresa?.id, { errorMessage: null });
  const invalidar = useInvalidarModelosAsiento();
  const [globalFilter, setGlobalFilter] = useRecordado('globalFilter', '');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [modeloEditando, setModeloEditando] = useState(null);
  const toast = useNotificar();

  function openNew() {
    setModeloEditando(null);
    setDialogVisible(true);
  }

  function openEdit(row) {
    setModeloEditando(row);
    setDialogVisible(true);
  }

  function handleSaved() {
    setDialogVisible(false);
    invalidar(empresa.id);
  }

  function handleDelete(row) {
    confirmDialog({
      message: `¿Está seguro de eliminar el asiento modelo "${row.descripcion || row.id}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteModelo(row.id, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Asiento modelo eliminado' });
          invalidar(empresa.id);
        } catch {
          toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar' });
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
      <BuscadorTabla value={globalFilter} onChange={setGlobalFilter} />
      <Button label="Agregar modelo" icon="fa-solid fa-plus" size="small" onClick={openNew} />
    </div>
  );

  const hasPaginator = modelos.length > 10;
  const totalRegistros = (
    <span className="total-registros">Total: {contarFiltradas(modelos, globalFilter, CAMPOS_BUSQUEDA)} registros</span>
  );

  return (
    <div className="page-contabilidad">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-copy" /> Asientos Modelo
        </h2>
      </div>

      <DataTable
        value={modelos}
        loading={loading}
        paginator={hasPaginator}
        rows={10}
        rowsPerPageOptions={[10, 15, 25, 50]}
        paginatorRight={totalRegistros}
        globalFilter={globalFilter}
        globalFilterFields={CAMPOS_BUSQUEDA}
        header={tableHeader}
        emptyMessage="No hay asientos modelo registrados"
        size="small"
        stripedRows
        removableSort
      >
        <Column field="id" header="Modelo" sortable style={{ width: '140px' }} />
        <Column field="descripcion" header="Descripción" sortable />
        <Column field="leyenda" header="Leyenda" sortable />
        <Column
          body={accionesTemplate}
          header="Acciones"
          alignHeader="center"
          style={{ width: '100px', textAlign: 'center' }}
        />
      </DataTable>

      <AsientoModeloDialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        onSaved={handleSaved}
        empresa={empresa?.id}
        modelo={modeloEditando}
        cuentas={cuentas}
        toast={toast}
      />
    </div>
  );
}
