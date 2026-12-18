import client from './client';
import { useInvalidar, useListaEmpresa } from './consultas';

// Compartido Proveedor (modulo COMPRA) / Cliente (modulo VENTA). PK modulo+id+empresa.
export const getPersonas = (modulo, empresa) => client.get('/iva/personas', { params: { modulo, empresa } });
export const getPersona = (modulo, id, empresa) => client.get(`/iva/personas/${modulo}/${id}/${empresa}`);
export const createPersona = data => client.post('/iva/personas', data);
export const updatePersona = (modulo, id, empresa, data) =>
  client.put(`/iva/personas/${modulo}/${id}/${empresa}`, data);
export const deletePersona = (modulo, id, empresa) => client.delete(`/iva/personas/${modulo}/${id}/${empresa}`);

// Clave ['personas', empresa, modulo]: invalidar por empresa refresca clientes y proveedores.
export const usePersonas = (modulo, empresa, opciones) =>
  useListaEmpresa('personas', empresa, (e, m) => getPersonas(m, e), {
    extra: [modulo],
    errorMessage: 'No se pudieron cargar las personas',
    ...opciones,
  });
export const useInvalidarPersonas = () => useInvalidar('personas');
