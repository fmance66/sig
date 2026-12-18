import { useQuery, useQueryClient } from '@tanstack/react-query';

// Listas por empresa que se comparten entre pantallas (combos y maestros).
// La clave es [recurso, empresa, ...extra]: invalidar [recurso, empresa]
// refresca todas las variantes de esa empresa.
export function useListaEmpresa(recurso, empresa, fetcher, { extra = [], errorMessage, enabled = true } = {}) {
  return useQuery({
    queryKey: [recurso, empresa, ...extra],
    queryFn: () => fetcher(empresa, ...extra).then(res => res.data.resultado),
    enabled: !!empresa && enabled,
    meta: { errorMessage },
  });
}

// Tablas globales (sin empresa), p. ej. monedas o proyectos.
export function useListaGlobal(recurso, fetcher, { errorMessage, enabled = true } = {}) {
  return useQuery({
    queryKey: [recurso],
    queryFn: () => fetcher().then(res => res.data.resultado),
    enabled,
    meta: { errorMessage },
  });
}

export function useInvalidar(recurso) {
  const queryClient = useQueryClient();
  return empresa => queryClient.invalidateQueries({ queryKey: empresa == null ? [recurso] : [recurso, empresa] });
}
