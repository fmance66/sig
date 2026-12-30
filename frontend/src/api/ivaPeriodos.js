import client from './client';
import { useInvalidar, useListaEmpresa } from './consultas';

// `periodo` es texto "MM/AAAA" (o "AAAAMM"): ordenarlo como string mezcla los años,
// así que se compara por año y mes.
function clavePeriodo({ periodo }) {
  const texto = String(periodo ?? '').trim();
  const [, mes, anio] = texto.match(/^(\d{1,2})\/(\d{4})$/) ?? [];
  if (anio) return Number(anio) * 100 + Number(mes);
  return /^\d{6}$/.test(texto) ? Number(texto) : 0;
}
export const compararPeriodos = (a, b) => clavePeriodo(a) - clavePeriodo(b);

// Más nuevo primero: así salen en todos los combos de período de I.V.A.
// PK compuesta periodo+empresa.
export const getPeriodos = async empresa => {
  const res = await client.get('/iva/periodos', { params: { empresa } });
  res.data.resultado = [...res.data.resultado].sort((a, b) => compararPeriodos(b, a));
  return res;
};
export const createPeriodo = data => client.post('/iva/periodos', data);
export const updatePeriodo = (periodo, empresa, data) => client.put(`/iva/periodos/${periodo}/${empresa}`, data);
export const deletePeriodo = (periodo, empresa) => client.delete(`/iva/periodos/${periodo}/${empresa}`);

// Generan asientos reales a partir de los comprobantes del período (ver
// backend/src/lib/contabilizarIva.js). Contabilizar solo toma comprobantes sin
// asiento todavía; Recalcular borra y regenera los ya contabilizados.
// encodeURIComponent: `periodo` tiene formato "MM/AAAA" en los datos reales (la
// barra rompería el path si no se codifica).
export const contabilizarPeriodo = (periodo, empresa) =>
  client.post(`/iva/periodos/${encodeURIComponent(periodo)}/${empresa}/contabilizar`);
export const recalcularPeriodo = (periodo, empresa) =>
  client.post(`/iva/periodos/${encodeURIComponent(periodo)}/${empresa}/recalcular`);

export const usePeriodosIva = (empresa, opciones) =>
  useListaEmpresa('periodosIva', empresa, getPeriodos, {
    errorMessage: 'No se pudieron cargar los períodos',
    ...opciones,
  });
export const useInvalidarPeriodosIva = () => useInvalidar('periodosIva');
