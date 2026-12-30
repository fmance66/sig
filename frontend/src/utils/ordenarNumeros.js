import { ObjectUtils } from 'primereact/utils';

// sortFunction para columnas numéricas de una DataTable. PostgreSQL manda los numeric y los
// count como texto, y el orden por defecto de PrimeReact los compara como tal: con importes
// negativos (notas de crédito) sale mal. Los vacíos van siempre al final.
// `field` puede ser una ruta ("totales.sueldo_neto").
export function ordenarNumeros({ data, field, order }) {
  const vacio = v => v === null || v === undefined || v === '';
  return [...data].sort((a, b) => {
    const x = ObjectUtils.resolveFieldData(a, field);
    const y = ObjectUtils.resolveFieldData(b, field);
    if (vacio(x) || vacio(y)) return vacio(x) - vacio(y);
    return order * (Number(x) - Number(y));
  });
}
