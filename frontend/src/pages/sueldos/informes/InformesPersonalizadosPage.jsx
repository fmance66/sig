import { useState, useEffect } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import FiltroTexto from '../liquidaciones/FiltroTexto';
import Filtros from '../../../components/Filtros';
import PeriodoSelect from '../../../components/PeriodoSelect';
import { informesPersonalizados, ejecutarInformePersonalizado } from '../../../api/informes';
import BotonVolver from '../../../components/BotonVolver';
import { useEmpresa } from '../../../context/EmpresaContext';
import './informes.css';
import { useNotificar } from '../../../context/NotificacionesContext';
import { useRecordado } from '../../../utils/useRecordado';

export default function InformesPersonalizadosPage() {
  const { empresa } = useEmpresa();
  const [informes, setInformes] = useState([]);
  const [informeId, setInformeId] = useRecordado('informeId', null);
  const [legajo, setLegajo] = useRecordado('legajo', '');
  const [periodo, setPeriodo] = useRecordado('periodo', '');
  const [resultado, setResultado] = useState({ columnas: [], filas: [] });
  const [loading, setLoading] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    informesPersonalizados
      .getAll()
      .then(res => setInformes(res.data.resultado))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setResultado({ columnas: [], filas: [] });
  }, [empresa?.id]);

  useEffect(() => {
    if (informeId) ejecutar();
  }, []);

  async function ejecutar(id = informeId, per = periodo) {
    if (!id) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Elegí un informe' });
      return;
    }
    setLoading(true);
    try {
      const res = await ejecutarInformePersonalizado(id, { legajo, periodo: per, empresa: empresa?.id });
      setResultado(res.data.resultado);
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'No se pudo ejecutar el informe';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setLoading(false);
    }
  }

  function handleInformeChange(e) {
    setInformeId(e.value);
    if (e.value) ejecutar(e.value);
    else setResultado({ columnas: [], filas: [] });
  }

  function handlePeriodoChange(e) {
    const nuevo = e.value || '';
    setPeriodo(nuevo);
    if (informeId) ejecutar(informeId, nuevo);
  }

  const informeOptions = informes.map(i => ({ label: `${i.id} — ${i.descripcion ?? ''}`, value: i.id }));

  return (
    <div className="page-informes">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-table-list" /> Informes Personalizados
        </h2>
      </div>

      <div className="informe-filtro">
        <div className="form-field informe-toolbar-extra">
          <label>Informe</label>
          <Dropdown
            value={informeId}
            options={informeOptions}
            onChange={handleInformeChange}
            disabled={loading}
            placeholder="Seleccionar informe"
            filter
            showClear
            style={{ width: '280px' }}
          />
        </div>
        <div className="form-field">
          <label>Período</label>
          <PeriodoSelect
            value={periodo}
            onChange={handlePeriodoChange}
            disabled={loading}
            empresa={empresa?.id}
            placeholder=""
            style={{ width: '340px' }}
          />
        </div>
        <Filtros
          botones={
            <>
              <Button
                label="Ejecutar"
                icon="fa-solid fa-play"
                size="small"
                onClick={() => ejecutar()}
                loading={loading}
              />
            </>
          }
          valores={{ legajo }}
        >
          <div className="form-field">
            <label>Legajo</label>
            <FiltroTexto value={legajo} onChange={e => setLegajo(e.target.value)} />
          </div>
        </Filtros>
      </div>

      <DataTable
        removableSort
        value={resultado.filas}
        loading={loading}
        paginator={resultado.filas.length > 20}
        rows={20}
        rowsPerPageOptions={[20, 50, 100]}
        size="small"
        stripedRows
        emptyMessage={informeId ? 'Sin resultados' : 'Elegí un informe'}
      >
        {resultado.columnas.map(c => (
          <Column key={c.campo} sortable field={c.campo} header={c.descripcion} />
        ))}
      </DataTable>
    </div>
  );
}
