import { test, expect } from '@playwright/test';
import { credenciales } from './helpers.js';

test.use({ storageState: { cookies: [], origins: [] } });

test('rechaza credenciales inválidas', async ({ page }) => {
  await page.goto('/login');
  await page.locator('#usuario').fill('no-existe-e2e');
  await page.locator('#password input').fill('incorrecta');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.locator('.p-toast-message-error')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('ingresa y cierra sesión', async ({ page }) => {
  const { usuario, password } = credenciales();
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await page.locator('#usuario').fill(usuario);
  await page.locator('#password input').fill(password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.locator('.header-usuario-nombre')).toBeVisible();

  await page.getByTitle('Cerrar sesión').click();
  await expect(page).toHaveURL(/\/login$/);
});
