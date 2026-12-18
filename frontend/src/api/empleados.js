import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import client from './client';

export const getEmpleados = (empresa, estado) => client.get('/empleados', { params: { empresa, estado } });
export const getEmpleado = id => client.get(`/empleados/${id}`);
export const createEmpleado = data => client.post('/empleados', data);
export const updateEmpleado = (id, data) => client.put(`/empleados/${id}`, data);
export const deleteEmpleado = id => client.delete(`/empleados/${id}`);

export const getEmpleadoLsd = id => client.get(`/empleados/${id}/lsd`);
export const updateEmpleadoLsd = (id, data) => client.put(`/empleados/${id}/lsd`, data);

// ['empleados', empresa] cubre activos e inactivos: al guardar o borrar se
// refrescan los dos listados.
export const empleadosKey = empresa => ['empleados', empresa];

export function useEmpleados(
  empresa,
  estado,
  { enabled = true, errorMessage = 'No se pudieron cargar los empleados' } = {},
) {
  return useQuery({
    queryKey: [...empleadosKey(empresa), estado],
    queryFn: () => getEmpleados(empresa, estado).then(res => res.data.resultado),
    enabled: !!empresa && enabled,
    meta: { errorMessage },
  });
}

export function useInvalidarEmpleados() {
  const queryClient = useQueryClient();
  return empresa => queryClient.invalidateQueries({ queryKey: empleadosKey(empresa) });
}

export function useEliminarEmpleado(empresa) {
  const invalidar = useInvalidarEmpleados();
  return useMutation({
    mutationFn: id => deleteEmpleado(id),
    onSuccess: () => invalidar(empresa),
  });
}
