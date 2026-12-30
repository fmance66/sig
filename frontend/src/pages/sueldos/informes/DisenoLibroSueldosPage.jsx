import DisenoFormularioPage, { MOTOR_DE_CAJAS } from './DisenoFormularioPage';
import { formulariosLibro } from '../../../api/informes';

const MODELOS_FIJOS = [MOTOR_DE_CAJAS, { label: 'Libro art. 52 Ley 20.744 (una hoja por recibo)', value: 'ART_52' }];

export default function DisenoLibroSueldosPage() {
  return (
    <DisenoFormularioPage
      api={formulariosLibro}
      titulo="Diseño de Libro de Sueldos"
      icono="fa-solid fa-pen-ruler"
      modelosFijos={MODELOS_FIJOS}
      activoOpcional
    />
  );
}
