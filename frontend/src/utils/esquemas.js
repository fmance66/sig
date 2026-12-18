import { z } from 'zod';

// Valor no vacío de cualquier tipo: los códigos pueden llegar numéricos al
// editar y las fechas como Date.
export const requerido = mensaje => z.any().refine(v => String(v ?? '').trim() !== '', mensaje);
