import client from './client';
import { useInvalidar, useListaEmpresa } from './consultas';

export const getCondicionesVenta = empresa => client.get('/iva/condiciones-venta', { params: { empresa } });
export const createCondicionVenta = data => client.post('/iva/condiciones-venta', data);
export const updateCondicionVenta = (id, empresa, data) => client.put(`/iva/condiciones-venta/${id}/${empresa}`, data);
export const deleteCondicionVenta = (id, empresa) => client.delete(`/iva/condiciones-venta/${id}/${empresa}`);

export const useCondicionesVenta = (empresa, opciones) =>
  useListaEmpresa('condicionesVenta', empresa, getCondicionesVenta, {
    errorMessage: 'No se pudieron cargar las condiciones de venta',
    ...opciones,
  });
export const useInvalidarCondicionesVenta = () => useInvalidar('condicionesVenta');
