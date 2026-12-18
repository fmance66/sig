import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// Solo lectura: el plan de cuentas es dato contable real de la empresa.
test('listado y plan de cuentas cargan los datos de la empresa', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'Contabilidad', 'Cuentas', 'Listado de Cuentas');

  const filas = page.locator('.p-datatable-tbody tr:not(.p-datatable-emptymessage)');
  await expect(filas.first()).toBeVisible();
  await expect(page.locator('.total-registros').first()).not.toHaveText('Total: 0 registros');

  await filas.first().getByRole('button').first().click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toBeHidden();

  await page.locator('.app-menubar').getByRole('menuitem', { name: 'Cuentas', exact: true }).click();
  await page.locator('.app-menubar').getByRole('menuitem', { name: 'Plan de Cuentas', exact: true }).click();
  await expect(page.locator('.p-treetable-tbody tr').first()).toBeVisible();
});
