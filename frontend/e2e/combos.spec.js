import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// Solo lectura: verifica los combos compartidos que ahora salen de la caché de
// TanStack Query (ejercicios, cuentas, períodos de IVA).
test('el combo de ejercicio arranca elegido y se reutiliza entre pantallas', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'Contabilidad', 'Asientos', 'Listado de Asientos');

  const comboEjercicio = page.locator('.p-dropdown').first();
  await expect(comboEjercicio.locator('.p-dropdown-label')).not.toHaveClass(/p-placeholder/);
  const ejercicio = await comboEjercicio.locator('.p-dropdown-label').innerText();
  await expect(page.locator('.p-datatable-tbody tr:not(.p-datatable-emptymessage)').first()).toBeVisible();

  const menubar = page.locator('.app-menubar');
  await menubar.getByRole('menuitem', { name: 'Asientos', exact: true }).click();
  await menubar.getByRole('menuitem', { name: 'Unión de Asientos', exact: true }).click();
  await expect(page.locator('.p-dropdown').first().locator('.p-dropdown-label')).toHaveText(ejercicio);
});

test('períodos de IVA muestran el total de registros', async ({ page }) => {
  await abrirConEmpresa(page);
  // El submenú y su único ítem se llaman igual: el ítem se busca dentro del desplegable.
  await irA(page, 'I.V.A.', 'Períodos');
  await page
    .locator('.app-menubar .p-submenu-list')
    .getByRole('menuitem', { name: 'Períodos', exact: true })
    .click();

  await expect(page.locator('.p-datatable-tbody tr:not(.p-datatable-emptymessage)').first()).toBeVisible();
  await expect(page.locator('.total-registros').first()).not.toHaveText('Total: 0 registros');
});
