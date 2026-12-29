import { useMutation, useQueryClient } from '@tanstack/react-query';
import client from './client';
import { useInvalidar, useListaGlobal } from './consultas';

export const getEmpresas = () => client.get('/empresas');
export const getEmpresa = id => client.get(`/empresas/${id}`);
export const createEmpresa = data => client.post('/empresas', data);
export const updateEmpresa = (id, data) => client.put(`/empresas/${id}`, data);
export const deleteEmpresa = id => client.delete(`/empresas/${id}`);

// El logo viaja aparte de los demás campos (BYTEA, no JSON) — se sube tal cual
// el archivo, con su content-type, y se sirve por GET como imagen directa.
export const getLogoUrl = (id, version) =>
  `${client.defaults.baseURL}/empresas/${id}/logo${version ? `?v=${version}` : ''}`;
export const uploadLogo = (id, file) =>
  client.put(`/empresas/${id}/logo`, file, { headers: { 'Content-Type': file.type } });
export const deleteLogo = id => client.delete(`/empresas/${id}/logo`);

// Copiado de configuración (conceptos + diseño de recibo/libro) entre empresas —
// ver CopiarConfiguracionPage.jsx. `incluir`: { conceptos, formulariosRecibo, formulariosLibro }.
export const tieneConfiguracion = id => client.get(`/empresas/${id}/tiene-configuracion`);
export const copiarConfiguracion = (id, origen, modo, incluir) =>
  client.post(`/empresas/${id}/copiar-configuracion`, { origen, modo, incluir });

export const useEmpresas = opciones =>
  useListaGlobal('empresas', getEmpresas, { errorMessage: 'No se pudieron cargar las empresas', ...opciones });

// Tilde "Mostrar en Inicio" desde el listado: manda solo ese campo y lo refleja
// al instante; si falla, la recarga del listado lo devuelve a su valor.
export function useMostrarEnInicio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, mostrar }) => updateEmpresa(id, { mostrar_inicio: mostrar }),
    onMutate: ({ id, mostrar }) =>
      queryClient.setQueryData(['empresas'], lista =>
        lista?.map(e => (e.id === id ? { ...e, mostrar_inicio: mostrar } : e)),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['empresas'] }),
  });
}

export const useInvalidarEmpresas = () => useInvalidar('empresas');
