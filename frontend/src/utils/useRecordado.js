import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useEmpresa } from '../context/EmpresaContext';

// Como useState, pero el valor sobrevive a salir de la pantalla y volver: es para
// filtros y buscadores. Se guarda en memoria por URL y se olvida al cambiar de
// empresa. Con `nombre` null no recuerda nada.
//
// No usarlo en pantallas que ejecutan procesos masivos (eliminar, recalcular,
// renumerar, generar): un filtro viejo podría afectar registros sin querer.
export function useRecordado(nombre, inicial) {
  const { recordados } = useEmpresa();
  const { pathname, search } = useLocation();
  const clave = nombre && `${pathname}${search}#${nombre}`;

  const leer = () => ({ clave, valor: recordados.has(clave) ? recordados.get(clave) : inicial });
  const [guardado, setGuardado] = useState(leer);

  // Compras y Ventas usan el mismo componente: al pasar de una a otra cambia la URL sin desmontarlo.
  let actual = guardado;
  if (guardado.clave !== clave) {
    actual = leer();
    setGuardado(actual);
  }

  const { valor } = actual;
  useEffect(() => {
    if (clave) recordados.set(clave, valor);
  }, [recordados, clave, valor]);

  const setValor = useCallback(
    nuevo => setGuardado(g => ({ ...g, valor: typeof nuevo === 'function' ? nuevo(g.valor) : nuevo })),
    [],
  );
  return [valor, setValor];
}

// Para abrir una URL con filtros propios (?periodo=...) sin que los pise lo recordado de una visita anterior.
export function olvidarPantalla(recordados, url) {
  for (const clave of [...recordados.keys()]) {
    if (clave.startsWith(`${url}#`)) recordados.delete(clave);
  }
}
