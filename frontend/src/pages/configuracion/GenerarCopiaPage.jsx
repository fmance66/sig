import { useState } from 'react';
import { Button } from 'primereact/button';
import * as api from '../../api/backup';
import BotonVolver from '../../components/BotonVolver';
import './CopiaSeguridadPage.css';
import { useNotificar } from '../../context/NotificacionesContext';

function timestamp() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

export default function GenerarCopiaPage() {
  const [generando, setGenerando] = useState(false);
  const toast = useNotificar();

  async function handleGenerar() {
    setGenerando(true);
    try {
      const res = await fetch(api.getGenerarUrl(), { credentials: 'include' });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.mensaje || 'Error al generar la copia de seguridad');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sig_backup_${timestamp()}.sql`;
      a.click();
      URL.revokeObjectURL(url);
      toast.current.show({ severity: 'success', summary: 'OK', detail: 'Copia de seguridad generada' });
    } catch (err) {
      toast.current.show({ severity: 'error', summary: 'Error', detail: err.message });
    } finally {
      setGenerando(false);
    }
  }

  return (
    <div className="page-backup">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-download" /> Generar copia de seguridad
        </h2>
      </div>

      <div className="backup-card">
        <p className="backup-card-desc">Descarga un archivo .sql con el contenido completo de la base de datos.</p>
        <Button label="Generar y descargar" icon="fa-solid fa-download" onClick={handleGenerar} loading={generando} />
      </div>

      <div className="backup-card backup-card--disabled">
        <h3 className="backup-card-title">
          <i className="fa-solid fa-cloud-arrow-up" /> Copia de seguridad en la nube{' '}
          <span className="backup-badge">En desarrollo</span>
        </h3>
        <p className="backup-card-desc">Copia automática a un almacenamiento externo. A definir el proveedor.</p>
      </div>

      <div className="backup-card backup-card--disabled">
        <h3 className="backup-card-title">
          <i className="fa-solid fa-clock" /> Programar copia de seguridad{' '}
          <span className="backup-badge">En desarrollo</span>
        </h3>
        <p className="backup-card-desc">Copias periódicas automáticas (diarias/semanales) sin intervención manual.</p>
      </div>
    </div>
  );
}
