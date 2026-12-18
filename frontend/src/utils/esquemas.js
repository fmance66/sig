import { z } from 'zod';

// Valor no vacío de cualquier tipo: los códigos pueden llegar numéricos al
// editar y las fechas como Date.
export const requerido = mensaje => z.any().refine(v => String(v ?? '').trim() !== '', mensaje);

// Para handleSubmit(onValido, avisarErrores(toast)): además del error en el
// campo, avisa el primero por si el campo está en otra pestaña o fuera de vista.
export const avisarErrores = toast => errores => {
  const detail = Object.values(errores)[0]?.message;
  if (detail) toast.current?.show({ severity: 'warn', summary: 'Atención', detail });
};
