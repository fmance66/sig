import client from './client';
import { useInvalidar, useListaEmpresa } from './consultas';

export const getImpuestos = empresa => client.get('/iva/impuestos', { params: { empresa } });
export const createImpuesto = data => client.post('/iva/impuestos', data);
export const updateImpuesto = (id, empresa, data) => client.put(`/iva/impuestos/${id}/${empresa}`, data);
export const deleteImpuesto = (id, empresa) => client.delete(`/iva/impuestos/${id}/${empresa}`);

export const useImpuestos = (empresa, opciones) =>
  useListaEmpresa('impuestos', empresa, getImpuestos, {
    errorMessage: 'No se pudieron cargar los impuestos',
    ...opciones,
  });
export const useInvalidarImpuestos = () => useInvalidar('impuestos');
