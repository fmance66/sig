import client from './client';
import { useInvalidar, useListaEmpresa } from './consultas';

export const getCentrosCosto = empresa => client.get('/contabilidad/centros-costo', { params: { empresa } });
export const createCentroCosto = data => client.post('/contabilidad/centros-costo', data);
export const updateCentroCosto = (id, empresa, data) =>
  client.put(`/contabilidad/centros-costo/${id}/${empresa}`, data);
export const deleteCentroCosto = (id, empresa) => client.delete(`/contabilidad/centros-costo/${id}/${empresa}`);

export const useCentrosCosto = (empresa, opciones) =>
  useListaEmpresa('centrosCosto', empresa, getCentrosCosto, {
    errorMessage: 'No se pudieron cargar los centros de costo',
    ...opciones,
  });
export const useInvalidarCentrosCosto = () => useInvalidar('centrosCosto');
