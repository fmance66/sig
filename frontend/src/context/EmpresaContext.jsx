import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { registrarEmpresaUsada } from '../utils/empresasUsadas';

const EmpresaContext = createContext(null);

export function EmpresaProvider({ children }) {
  const [empresa, setEmpresaActiva] = useState(null);
  const { usuario } = useAuth();
  const empresaDeUsuario = useRef(null);

  // Al ingresar otro usuario no debe heredar la empresa seleccionada por el anterior.
  useEffect(() => {
    if (!usuario) return;
    if (empresaDeUsuario.current !== usuario.id) setEmpresaActiva(null);
    empresaDeUsuario.current = usuario.id;
  }, [usuario]);

  function setEmpresa(nueva) {
    if (nueva && usuario) registrarEmpresaUsada(usuario.id, nueva.id);
    setEmpresaActiva(nueva);
  }

  return <EmpresaContext.Provider value={{ empresa, setEmpresa }}>{children}</EmpresaContext.Provider>;
}

export function useEmpresa() {
  return useContext(EmpresaContext);
}
