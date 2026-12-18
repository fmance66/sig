import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import client from './client';

export const getCuentas = empresa => client.get('/contabilidad/cuentas', { params: { empresa } });
export const getArbolCuentas = empresa => client.get('/contabilidad/cuentas/arbol', { params: { empresa } });
export const getCuenta = (id, empresa) => client.get(`/contabilidad/cuentas/${id}/${empresa}`);
export const createCuenta = data => client.post('/contabilidad/cuentas', data);
export const updateCuenta = (id, empresa, data) => client.put(`/contabilidad/cuentas/${id}/${empresa}`, data);
export const deleteCuenta = (id, empresa) => client.delete(`/contabilidad/cuentas/${id}/${empresa}`);

export const getCentrosCostoDeCuenta = (id, empresa) =>
  client.get(`/contabilidad/cuentas/${id}/${empresa}/centros-costo`);
export const setCentrosCostoDeCuenta = (id, empresa, data) =>
  client.put(`/contabilidad/cuentas/${id}/${empresa}/centros-costo`, data);

// Clave compartida: cualquier pantalla que guarde o borre una cuenta invalida
// ['cuentas', empresa] y se refrescan listado, árbol y combos de esa empresa.
export const cuentasKey = empresa => ['cuentas', empresa];

export function useCuentas(empresa, { errorMessage = 'No se pudo cargar el listado de cuentas' } = {}) {
  return useQuery({
    queryKey: cuentasKey(empresa),
    queryFn: () => getCuentas(empresa).then(res => res.data.resultado),
    enabled: !!empresa,
    meta: { errorMessage },
  });
}

export function useArbolCuentas(empresa, { errorMessage = 'No se pudo cargar el plan de cuentas' } = {}) {
  return useQuery({
    queryKey: [...cuentasKey(empresa), 'arbol'],
    queryFn: () => getArbolCuentas(empresa).then(res => res.data.resultado),
    enabled: !!empresa,
    meta: { errorMessage },
  });
}

export function useInvalidarCuentas() {
  const queryClient = useQueryClient();
  return empresa => queryClient.invalidateQueries({ queryKey: cuentasKey(empresa) });
}

export function useEliminarCuenta(empresa) {
  const invalidar = useInvalidarCuentas();
  return useMutation({
    mutationFn: id => deleteCuenta(id, empresa),
    onSuccess: () => invalidar(empresa),
  });
}
