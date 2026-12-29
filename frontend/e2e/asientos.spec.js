import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// Solo tilda y cambia de ejercicio: no elimina nada.
test('cambiar de ejercicio vacía la selección de asientos', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'Contabilidad', 'Asientos', 'Listado de Asientos');
  const eliminar = page.getByRole('button', { name: /Eliminar seleccionados/ });
  const ejercicio = page.locator('.filtros-toolbar .p-dropdown').first();
  const elegirOtro = async () => {
    await ejercicio.click();
    await page.locator('.p-dropdown-panel .p-dropdown-item:not(.p-highlight)').first().click();
  };

  // El ejercicio activo puede no tener asientos todavía.
  const filas = page.locator('.p-datatable-tbody tr:has(.p-checkbox)');
  await expect(page.locator('.p-datatable-tbody tr').first()).toBeVisible();
  if (!(await filas.count())) await elegirOtro();
  await filas.first().locator('.p-checkbox').click();
  await expect(eliminar).toContainText('(1)');

  await elegirOtro();
  await expect(eliminar).toContainText('(0)');
  await expect(eliminar).toBeDisabled();
});
