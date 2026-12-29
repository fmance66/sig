import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const TIPOGRAFIA = [
  ['"Inter var", sans-serif', '"Roboto Variable", Roboto, sans-serif'],
  ['"cv02", "cv03", "cv04", "cv11"', 'normal'],
  ['border-radius: 6px', 'border-radius: 4px'],
];

// Reemplazos sobre cada tema de PrimeReact: cambian el azul de fábrica por la
// paleta propia en todos los componentes a la vez (ver tokens.css).
const TEMAS = {
  'lara-light-blue': [
    ...TIPOGRAFIA,
    ['#3b82f6', '#12658c'],
    ['#2563eb', '#0d5273'],
    ['#1d4ed8', '#0b4561'],
    ['#bfdbfe', '#b7d6e4'],
    ['#eff6ff', '#e6f0f5'],
    ['#4b5563', '#333b45'],
    ['#f6f9fc', '#f3f5f7'],
    ['#dfe7ef', '#dfe3e8'],
    ['--surface-ground: #f9fafb', '--surface-ground: #fafafa'],
  ],
  'lara-dark-blue': [
    ...TIPOGRAFIA,
    ['#60a5fa', '#5fb3d6'],
    ['#93c5fd', '#8ccbe4'],
    ['#bfdbfe', '#b9dfee'],
    ['rgba(96, 165, 250,', 'rgba(95, 179, 214,'],
  ],
};

// Los temas de PrimeReact se cargan con un <link id="tema"> que se cambia en
// vivo (modo oscuro); por eso van a public/temas (ignorado en git) con sus
// fuentes, copiados desde node_modules en cada arranque de Vite.
function copiarTemas() {
  return {
    name: 'copiar-temas',
    buildStart() {
      const require = createRequire(import.meta.url);
      const temas = join(dirname(require.resolve('primereact/package.json')), 'resources', 'themes');
      for (const [tema, reemplazos] of Object.entries(TEMAS)) {
        const destino = join('public', 'temas', tema);
        cpSync(join(temas, tema), destino, { recursive: true });
        const hoja = join(destino, 'theme.css');
        const css = reemplazos.reduce((s, [de, a]) => s.replaceAll(de, a), readFileSync(hoja, 'utf8'));
        writeFileSync(hoja, css);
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
