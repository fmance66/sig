import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { confirmDialog } from 'primereact/confirmdialog';
import BuscadorTabla from '../../components/BuscadorTabla';
import * as api from '../../api/ivaModelosComprobante';
import { useModelosComprobante, useInvalidarModelosComprobante } from '../../api/ivaModelosComprobante';
import { useEmpresa } from '../../context/EmpresaContext';
import BotonVolver from '../../components/BotonVolver';
import ModeloComprobanteDialog from './ModeloComprobanteDialog';
import './iva.css';
import { useNotificar } from '../../context/NotificacionesContext';
import { useRecordado } from '../../utils/useRecordado';
import { ordenarNumeros } from '../../utils/ordenarNumeros';
import { contarFiltradas } from '../../utils/contarFiltradas';

const SIN_REGISTROS = [];

const CAMPOS_BUSQUEDA = ['id', 'descripcion'];

export default function ModeloComprobantePage() {
  const { empresa } = useEmpresa();
  const { data: registros = SIN_REGISTROS, isLoading: loading } = useModelosComprobante(empresa?.id, {
    errorMessage: 'No se pudo cargar el listado de modelos de comprobante',
  });
  const invalidar = useInvalidarModelosComprobante();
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
      message: `¿Está seguro de eliminar el modelo de comprobante "${row.descripcion}"?`,
      header: 'Confirmar eliminación',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await api.deleteModeloComprobante(row.id, empresa.id);
          toast.current.show({ severity: 'success', summary: 'OK', detail: 'Modelo de comprobante eliminado' });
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
      <BuscadorTabla value={globalFilter} onChange={setGlobalFilter} />
      <Button label="Agregar modelo de comprobante" icon="fa-solid fa-plus" size="small" onClick={openNew} />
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
          <i className="fa-solid fa-table-cells" /> Modelo de Comprobante
        </h2>
      </div>

      <DataTable
        value={registros}
        loading={loading}
        paginator={hasPaginator}
        rows={10}
        rowsPerPageOptions={[10, 15, 25, 50]}
        paginatorRight={totalRegistros}
        globalFilter={globalFilter}
        globalFilterFields={CAMPOS_BUSQUEDA}
        header={tableHeader}
        emptyMessage="No hay modelos de comprobante registrados"
        size="small"
        stripedRows
        removableSort
      >
        <Column field="id" header="Código" sortable style={{ width: '90px' }} />
        <Column field="descripcion" header="Descripción" sortable />
        <Column field="modulo" header="Módulo" sortable style={{ width: '110px' }} />
        <Column field="orden" header="Orden" sortFunction={ordenarNumeros} sortable style={{ width: '90px' }} />
        <Column
          body={accionesTemplate}
          header="Acciones"
          alignHeader="center"
          style={{ width: '100px', textAlign: 'center' }}
        />
      </DataTable>

      <ModeloComprobanteDialog
        visible={dialogVisible}
        onHide={() => setDialogVisible(false)}
        onSaved={handleSaved}
        empresa={empresa?.id}
        modelo={editando}
        toast={toast}
      />
    </div>
  );
}
