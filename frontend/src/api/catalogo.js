import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import client from './client';

export function createCatalogoApi(basePath) {
  return {
    getAll: () => client.get(basePath),
    getOne: id => client.get(`${basePath}/${encodeURIComponent(id)}`),
    create: data => client.post(basePath, data),
    update: (id, data) => client.put(`${basePath}/${encodeURIComponent(id)}`, data),
    remove: id => client.delete(`${basePath}/${encodeURIComponent(id)}`),
  };
}

const catalogoKey = basePath => ['catalogo', basePath];

export function useCatalogo(basePath, { errorMessage } = {}) {
  return useQuery({
    queryKey: catalogoKey(basePath),
    queryFn: () => client.get(basePath).then(res => res.data.resultado),
    meta: { errorMessage },
  });
}

// guardar.mutate({ id, data }): con id modifica, sin id crea.
export function useGuardarCatalogo(basePath) {
  const queryClient = useQueryClient();
  const api = createCatalogoApi(basePath);
  return useMutation({
    mutationFn: ({ id, data }) => (id != null ? api.update(id, data) : api.create(data)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogoKey(basePath) }),
  });
}

export function useEliminarCatalogo(basePath) {
  const queryClient = useQueryClient();
  const api = createCatalogoApi(basePath);
  return useMutation({
    mutationFn: id => api.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogoKey(basePath) }),
  });
}
