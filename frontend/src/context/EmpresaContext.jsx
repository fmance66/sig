import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';

const EmpresaContext = createContext(null);

export function EmpresaProvider({ children }) {
  const [empresa, setEmpresa] = useState(null);
  const { usuario } = useAuth();
  const empresaDeUsuario = useRef(null);

  // Al ingresar otro usuario no debe heredar la empresa seleccionada por el anterior.
  useEffect(() => {
    if (!usuario) return;
    if (empresaDeUsuario.current !== usuario.id) setEmpresa(null);
    empresaDeUsuario.current = usuario.id;
  }, [usuario]);
  return (
    <EmpresaContext.Provider value={{ empresa, setEmpresa }}>
      {children}
    </EmpresaContext.Provider>
  );
}

export function useEmpresa() {
  return useContext(EmpresaContext);
}
