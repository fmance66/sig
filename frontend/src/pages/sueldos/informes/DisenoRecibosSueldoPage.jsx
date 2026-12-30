import DisenoFormularioPage, { MOTOR_DE_CAJAS } from './DisenoFormularioPage';
import { formulariosRecibo } from '../../../api/informes';

const MODELOS_FIJOS = [
  MOTOR_DE_CAJAS,
  { label: 'Formato Ley 27.802 (Decreto 407/2026)', value: 'LEY_27802' },
  { label: 'Modelo iProfesional (costo total empleador)', value: 'IPROFESIONAL' },
];

export default function DisenoRecibosSueldoPage() {
  return (
    <DisenoFormularioPage
      api={formulariosRecibo}
      titulo="Diseño de Recibos de Sueldo"
      icono="fa-solid fa-pen-ruler"
      modelosFijos={MODELOS_FIJOS}
    />
  );
}
