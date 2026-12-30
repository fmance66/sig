import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import client from './client';

const ruta = (id, convenio) => `/categorias/${encodeURIComponent(id)}/${encodeURIComponent(convenio)}`;

export function useCategorias(convenio) {
  return useQuery({
    queryKey: ['categorias', convenio],
    queryFn: () => client.get('/categorias', { params: { convenio } }).then(res => res.data.resultado),
    enabled: !!convenio,
    meta: { errorMessage: 'No se pudieron cargar las categorías' },
  });
}

// También se refrescan la ficha y el listado de empleados (muestran la descripción) y el
// listado de convenios (muestra cuántas categorías tiene cada uno).
function useRefrescar() {
  const queryClient = useQueryClient();
  return () =>
    [['categorias'], ['empleados-categorias'], ['empleados'], ['catalogo', '/convenios']].forEach(queryKey =>
      queryClient.invalidateQueries({ queryKey }),
    );
}

// guardar.mutate({ id, data }): con id modifica, sin id crea.
export function useGuardarCategoria(convenio) {
  return useMutation({
    mutationFn: ({ id, data }) =>
      id != null ? client.put(ruta(id, convenio), data) : client.post('/categorias', { ...data, convenio }),
    onSuccess: useRefrescar(),
  });
}

export function useEliminarCategoria(convenio) {
  return useMutation({
    mutationFn: id => client.delete(ruta(id, convenio)),
    onSuccess: useRefrescar(),
  });
}
