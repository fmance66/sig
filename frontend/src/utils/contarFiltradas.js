import { FilterService } from 'primereact/api';
import { ObjectUtils } from 'primereact/utils';

// Cuántas filas deja ver el buscador global de una DataTable. No se usa su onValueChange
// porque solo avisa al escribir: con un texto ya cargado cuenta antes de que lleguen los datos.
export function contarFiltradas(filas, texto, campos) {
  if (!texto) return filas.length;
  return filas.filter(fila =>
    campos.some(campo => FilterService.filters.contains(ObjectUtils.resolveFieldData(fila, campo), texto)),
  ).length;
}
