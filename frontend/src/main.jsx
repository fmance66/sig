import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

import '@fontsource-variable/roboto';
import 'primeicons/primeicons.css';
import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import './styles/tokens.css';
import './styles/tailwind.css';
import './styles/compact-inputs.css';
import './styles/global-tables.css';
import './styles/superficies.css';

// Las páginas se cargan bajo demanda: si se publicó una versión nueva mientras
// la pestaña estaba abierta, los archivos viejos ya no existen y el import falla.
// Recargar trae la versión nueva (una sola vez por minuto, para no entrar en bucle).
window.addEventListener('vite:preloadError', () => {
  const ultima = Number(sessionStorage.getItem('recargaPorVersion') || 0);
  if (Date.now() - ultima < 60_000) return;
  sessionStorage.setItem('recargaPorVersion', String(Date.now()));
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
