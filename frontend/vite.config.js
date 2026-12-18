import { cpSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const TEMAS = ['lara-light-blue', 'lara-dark-blue'];

// Los temas de PrimeReact se cargan con un <link id="tema"> que se cambia en
// vivo (modo oscuro); por eso van a public/temas (ignorado en git) con sus
// fuentes, copiados desde node_modules en cada arranque de Vite.
function copiarTemas() {
  return {
    name: 'copiar-temas',
    buildStart() {
      const require = createRequire(import.meta.url);
      const temas = join(dirname(require.resolve('primereact/package.json')), 'resources', 'themes');
      for (const tema of TEMAS) {
        cpSync(join(temas, tema), join('public', 'temas', tema), { recursive: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [copiarTemas(), react(), tailwindcss()],
  server: {
    port: 3000,
    open: !process.env.E2E,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
});
