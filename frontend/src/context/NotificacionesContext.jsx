import { createContext, useContext, useRef } from 'react';
import { Toast } from 'primereact/toast';
import { ConfirmDialog } from 'primereact/confirmdialog';

const NotificacionesContext = createContext(null);

// Un solo Toast y un solo ConfirmDialog para toda la app. confirmDialog() de
// PrimeReact ya es global: alcanza con que haya un <ConfirmDialog /> montado.
export function NotificacionesProvider({ children }) {
  const toast = useRef(null);
  return (
    <NotificacionesContext.Provider value={toast}>
      {/* Arriba al centro: a la derecha tapaba el buscador y el usuario, y en el
          medio de la pantalla tapaba el formulario o la grilla en uso. */}
      <Toast ref={toast} position="top-center" />
      <ConfirmDialog />
      {children}
    </NotificacionesContext.Provider>
  );
}

// Devuelve el ref del Toast global: se usa igual que el useRef local que
// reemplaza (toast.current.show(...)) y se puede pasar como prop.
// eslint-disable-next-line react-refresh/only-export-components
export function useNotificar() {
  return useContext(NotificacionesContext);
}
