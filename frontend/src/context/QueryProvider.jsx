import { useState } from 'react';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useNotificar } from './NotificacionesContext';

function noReintentar(error) {
  const status = error?.response?.status;
  return status >= 400 && status < 500;
}

// Va dentro de NotificacionesProvider: los errores de carga se avisan con el
// Toast global usando meta.errorMessage de cada consulta, en vez de un
// try/catch por pantalla.
export function QueryProvider({ children }) {
  const toast = useNotificar();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (_error, query) => {
            const detail = query.meta?.errorMessage;
            if (detail) toast.current?.show({ severity: 'error', summary: 'Error', detail });
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: (intentos, error) => intentos < 1 && !noReintentar(error),
          },
          mutations: { retry: false },
        },
      }),
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
