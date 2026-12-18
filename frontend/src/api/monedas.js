import client from './client';
import { useListaGlobal } from './consultas';

export const getMonedas = () => client.get('/monedas');

export const useMonedas = opciones =>
  useListaGlobal('monedas', getMonedas, { errorMessage: 'No se pudieron cargar las monedas', ...opciones });
