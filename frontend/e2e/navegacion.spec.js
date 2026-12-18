import { test, expect } from '@playwright/test';
import { abrirConEmpresa } from './helpers.js';

test('Ctrl+K busca una pantalla, navega y muestra las migas', async ({ page }) => {
  await abrirConEmpresa(page);
  await page.keyboard.press('Control+k');
  const buscador = page.getByLabel('Buscar pantalla');
  await buscador.fill('empleados activ');
  await expect(page.getByRole('option').first()).toContainText('Empleados activos');
  await buscador.press('Enter');

  await expect(page.locator('.app-migas')).toContainText('Sueldos');
  await expect(page.locator('.app-migas-actual')).toHaveText('Empleados activos');
  await expect(page.locator('.module-btn.active')).toContainText('Sueldos');
  await expect(page.locator('.p-datatable-tbody tr').first()).toBeVisible();
});
