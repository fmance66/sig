import { test, expect } from '@playwright/test';
import { abrirConEmpresa } from './helpers.js';

test('al elegir empresa aparecen los módulos', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.module-btn', { hasText: 'Sueldos' })).toHaveCount(0);

  await abrirConEmpresa(page);
  await expect(page.locator('.module-btn', { hasText: 'Sueldos' })).toBeVisible();

  await page.getByTitle('Cerrar empresa').click();
  await expect(page.getByRole('button', { name: 'Seleccionar empresa' })).toBeVisible();
});
