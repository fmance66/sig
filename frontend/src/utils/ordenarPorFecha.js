import { ObjectUtils } from 'primereact/utils';

// Arma una sortFunction que ordena la columna por la fecha de otro campo. Las filas sin fecha van al final.
export function ordenarPorFecha(campo) {
  const fecha = fila => {
    const valor = ObjectUtils.resolveFieldData(fila, campo);
    return valor ? new Date(valor).getTime() : null;
  };
  return ({ data, order }) =>
    [...data].sort((a, b) => {
      const x = fecha(a);
      const y = fecha(b);
      if (x === null || y === null) return (x === null) - (y === null);
      return order * (x - y);
    });
}
