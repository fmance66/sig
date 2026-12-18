import { test as setup, expect } from '@playwright/test';
import { ESTADO_SESION } from '../playwright.config.js';
import { credenciales } from './helpers.js';

setup('iniciar sesión', async ({ page }) => {
  const { usuario, password } = credenciales();
  await page.goto('/login');
  await page.locator('#usuario').fill(usuario);
  await page.locator('#password input').fill(password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.locator('.header-usuario-nombre')).toBeVisible();
  await page.context().storageState({ path: ESTADO_SESION });
});
