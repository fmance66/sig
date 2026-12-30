import { useState, useEffect } from 'react';
import { Button } from 'primereact/button';
import InformeFiltro, { FILTRO_VACIO } from './InformeFiltro';
import RecibosConceptosTable from './RecibosConceptosTable';
import { useEmpresa } from '../../../context/EmpresaContext';
import * as api from '../../../api/informes';
import BotonVolver from '../../../components/BotonVolver';
import './informes.css';
import { useNotificar } from '../../../context/NotificacionesContext';
import { useRecordado } from '../../../utils/useRecordado';

export default function RecibosSueldoPage() {
  const { empresa } = useEmpresa();
  const [filtro, setFiltro] = useRecordado('filtro', FILTRO_VACIO);
  const [consultado, setConsultado] = useRecordado('consultado', false);
  const [recibos, setRecibos] = useState([]);
  const [seleccion, setSeleccion] = useState([]);
  const [loading, setLoading] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    setRecibos([]);
    setSeleccion([]);
  }, [empresa?.id]);

  // Al volver a la pantalla se repite la consulta que había quedado a la vista.
  useEffect(() => {
    if (consultado) buscar();
  }, []);

  async function buscar(f = filtro) {
    setConsultado(true);
    setLoading(true);
    try {
      const res = await api.getRecibosSueldo({ ...f, empresa: empresa?.id });
      const data = res.data.resultado.recibos;
      setRecibos(data);
      setSeleccion(data);
    } catch {
      toast.current.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los recibos' });
    } finally {
      setLoading(false);
    }
  }

  function vaciar() {
    setConsultado(false);
    setRecibos([]);
    setSeleccion([]);
  }

  function limpiar() {
    setFiltro(FILTRO_VACIO);
    vaciar();
  }

  function descargarPdf() {
    if (!recibos.length) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Primero buscá los recibos a exportar' });
      return;
    }
    window.open(api.getReciboSueldoPdfUrl({ ...filtro, empresa: empresa?.id }, seleccion), '_blank');
  }

  return (
    <div className="page-informes">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-file-invoice-dollar" /> Recibos de Sueldo
        </h2>
      </div>

      <InformeFiltro
        filtro={filtro}
        onChange={setFiltro}
        onBuscar={buscar}
        onLimpiar={limpiar}
        onSinPeriodo={vaciar}
        loading={loading}
        actions={
          <Button
            label={seleccion.length ? `Descargar PDF (${seleccion.length})` : 'Descargar PDF'}
            icon="fa-solid fa-file-pdf"
            size="small"
            className="p-button-outlined"
            onClick={descargarPdf}
          />
        }
      />

      <RecibosConceptosTable
        recibos={recibos}
        selection={seleccion}
        onSelectionChange={e => setSeleccion(e.value)}
        mostrarTotal
      />
    </div>
  );
}
