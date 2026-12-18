import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Credenciales y empresa de prueba: e2e/.env.local (ignorado por git), ver e2e/README.md.
if (existsSync('e2e/.env.local')) process.loadEnvFile('e2e/.env.local');

export const ESTADO_SESION = 'e2e/.auth/sesion.json';

export default defineConfig({
  testDir: 'e2e',
  // Corren contra la base real: en serie para que no se pisen entre sí.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:3000',
    locale: 'es-AR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.js/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: ESTADO_SESION },
      dependencies: ['setup'],
    },
  ],
  webServer: [
    {
      command: 'npm start',
      cwd: '../backend',
      url: 'http://localhost:3001/api/auth/me',
      // Sin sesión /auth/me devuelve 401, que Playwright ya toma como "servidor listo".
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'npx vite',
      url: 'http://localhost:3000',
      env: { E2E: '1' },
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
