import client from './client';
import { useInvalidar, useListaEmpresa } from './consultas';
import { useRecordado } from '../utils/useRecordado';

export const getEjercicios = empresa => client.get('/contabilidad/ejercicios', { params: { empresa } });
export const createEjercicio = data => client.post('/contabilidad/ejercicios', data);
export const updateEjercicio = (id, empresa, data) => client.put(`/contabilidad/ejercicios/${id}/${empresa}`, data);
export const deleteEjercicio = (id, empresa) => client.delete(`/contabilidad/ejercicios/${id}/${empresa}`);

export const useEjercicios = (empresa, opciones) =>
  useListaEmpresa('ejercicios', empresa, getEjercicios, {
    errorMessage: 'No se pudieron cargar los ejercicios',
    ...opciones,
  });
export const useInvalidarEjercicios = () => useInvalidar('ejercicios');

const SIN_EJERCICIOS = [];

function ejercicioPorDefecto(lista) {
  const activo = lista.find(e => e.estado === 'ACTIVO');
  if (activo) return activo.id;
  const masReciente = [...lista].sort((a, b) => new Date(b.fecha_desde || 0) - new Date(a.fecha_desde || 0))[0];
  return masReciente ? masReciente.id : null;
}

// Combo de ejercicio que arranca en el activo (o el más reciente). La elección
// del usuario se guarda junto con la empresa para que al cambiar de empresa
// vuelva al ejercicio por defecto de la nueva. `recordar` es para los listados,
// no para las pantallas que procesan el ejercicio entero (ver useRecordado).
export function useEjercicioSeleccionado(empresa, { recordar = false } = {}) {
  const { data: ejercicios = SIN_EJERCICIOS } = useEjercicios(empresa);
  const [elegido, setElegido] = useRecordado(recordar ? 'ejercicio' : null, null);
  const ejercicio = elegido && elegido.empresa === empresa ? elegido.id : ejercicioPorDefecto(ejercicios);
  return { ejercicios, ejercicio, setEjercicio: id => setElegido({ empresa, id }) };
}
