import { useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { Checkbox } from 'primereact/checkbox';
import { confirmDialog } from 'primereact/confirmdialog';
import * as api from '../../api/backup';
import BotonVolver from '../../components/BotonVolver';
import './CopiaSeguridadPage.css';
import { useNotificar } from '../../context/NotificacionesContext';

export default function RestaurarCopiaPage() {
  const [archivo, setArchivo] = useState(null);
  const [confirmado, setConfirmado] = useState(false);
  const [restaurando, setRestaurando] = useState(false);
  const fileInputRef = useRef(null);
  const toast = useNotificar();

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setArchivo(file);
    setConfirmado(false);
  }

  function handleRestaurarClick() {
    confirmDialog({
      message: `Esto reemplaza TODOS los datos actuales de la base por el contenido de "${archivo.name}". La acción no se puede deshacer. ¿Confirma?`,
      header: 'Confirmar restauración',
      icon: 'fa-solid fa-triangle-exclamation',
      acceptLabel: 'Restaurar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: restaurar,
    });
  }

  async function restaurar() {
    setRestaurando(true);
    try {
      const contenido = await archivo.text();
      await api.restaurar(contenido);
      toast.current.show({ severity: 'success', summary: 'OK', detail: 'Base de datos restaurada' });
      setArchivo(null);
      setConfirmado(false);
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'No se pudo restaurar la copia de seguridad';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setRestaurando(false);
    }
  }

  return (
    <div className="page-backup">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-upload" /> Restaurar copia de seguridad
        </h2>
      </div>

      <div className="backup-card backup-card--danger">
        <p className="backup-card-desc">
          <i className="fa-solid fa-triangle-exclamation warning-icon" /> Reemplaza todos los datos actuales de la base
          por los del archivo elegido. Esta acción no se puede deshacer.
        </p>

        <div className="backup-restaurar-file">
          <Button
            label={archivo ? 'Cambiar archivo' : 'Elegir archivo .sql'}
            icon="fa-solid fa-file-arrow-up"
            className="p-button-outlined"
            onClick={() => fileInputRef.current?.click()}
            disabled={restaurando}
          />
          {archivo && <span className="backup-file-name">{archivo.name}</span>}
          <input className="hidden" ref={fileInputRef} type="file" accept=".sql" onChange={handleFileChange} />
        </div>

        {archivo && (
          <>
            <div className="form-field form-field--checkbox">
              <Checkbox inputId="confirmaRestauracion" checked={confirmado} onChange={e => setConfirmado(e.checked)} />
              <label htmlFor="confirmaRestauracion">
                Entiendo que esta acción reemplaza todos los datos actuales de la base
              </label>
            </div>
            <Button
              label="Restaurar"
              icon="fa-solid fa-triangle-exclamation"
              className="p-button-danger"
              onClick={handleRestaurarClick}
              loading={restaurando}
              disabled={!confirmado}
            />
          </>
        )}
      </div>
    </div>
  );
}
