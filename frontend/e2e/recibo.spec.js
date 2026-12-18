import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// Solo lectura: liquidar modificaría datos reales de la empresa.
test('lista los recibos de un período y abre uno', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'Sueldos', 'Liquidaciones', 'Listado de recibos');

  await page.locator('.filtros-toolbar .p-dropdown').first().click();
  await page.locator('.periodo-select-panel .p-dropdown-item').first().click();
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();

  const filas = page.locator('.p-datatable-tbody tr:not(.p-datatable-emptymessage)');
  await expect(filas.first()).toBeVisible();

  await filas.first().locator('button:has(.fa-arrow-up-right-from-square)').click();
  await expect(page).toHaveURL(/\/sueldos\/liquidaciones\/recibo\//);
  await expect(page.locator('.page-title')).toContainText('CCT');
});
