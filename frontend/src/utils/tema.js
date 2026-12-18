import { useSyncExternalStore } from 'react';

const HOJAS = { claro: '/temas/lara-light-blue/theme.css', oscuro: '/temas/lara-dark-blue/theme.css' };

// Cambia el tema de PrimeReact y los tokens propios (data-tema en <html>).
// localStorage solo evita el parpadeo al recargar; la preferencia vive en la base.
export function aplicarTema(tema) {
  const valor = tema === 'oscuro' ? 'oscuro' : 'claro';
  const link = document.getElementById('tema');
  if (link && !link.href.endsWith(HOJAS[valor])) link.href = HOJAS[valor];
  document.documentElement.dataset.tema = valor;
  localStorage.setItem('tema', valor);
}

// Chart.js dibuja en canvas y no resuelve var(--...): necesita colores concretos.
const COLORES_GRAFICO = {
  claro: { texto: '#4b5563', textoSuave: '#6b7280', grilla: '#e2e8f0' },
  oscuro: { texto: 'rgba(255,255,255,0.87)', textoSuave: 'rgba(255,255,255,0.6)', grilla: 'rgba(255,255,255,0.12)' },
};

function suscribirTema(aviso) {
  const observador = new MutationObserver(aviso);
  observador.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
  return () => observador.disconnect();
}

const temaActual = () => (document.documentElement.dataset.tema === 'oscuro' ? 'oscuro' : 'claro');

export function useColoresGrafico() {
  return COLORES_GRAFICO[useSyncExternalStore(suscribirTema, temaActual)];
}
