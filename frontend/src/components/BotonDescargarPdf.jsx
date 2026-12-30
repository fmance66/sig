import { Button } from 'primereact/button';

// Abre el PDF en otra pestaña, desde donde se ve, se imprime o se guarda.
export default function BotonDescargarPdf({ url, disabled }) {
  return (
    <Button
      label="Descargar PDF"
      icon="fa-solid fa-file-pdf"
      size="small"
      className="p-button-outlined"
      onClick={() => window.open(url, '_blank')}
      disabled={disabled}
    />
  );
}
