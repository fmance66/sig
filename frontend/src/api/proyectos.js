import client from './client';
import { useListaGlobal } from './consultas';

export const getProyectos = () => client.get('/proyectos');

export const useProyectos = opciones =>
  useListaGlobal('proyectos', getProyectos, { errorMessage: 'No se pudieron cargar los proyectos', ...opciones });
