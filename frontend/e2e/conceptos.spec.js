import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// Solo lectura: las fórmulas de los conceptos son configuración real de la
// empresa. Se abre uno existente y se cancela; el alta se valida sin guardar.
test('abre un concepto con sus fórmulas y valida el alta', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'Sueldos', 'Conceptos', 'Conceptos de liquidación');

  const filas = page.locator('.p-datatable-tbody tr:not(.p-datatable-emptymessage)');
  await expect(filas.first()).toBeVisible();
  const nombre = (await filas.first().locator('td').nth(1).innerText()).trim();

  const dialogo = page.getByRole('dialog');
  await filas.first().getByRole('button').first().click();
  await expect(dialogo.locator('input[name="descripcion"]')).toHaveValue(nombre);
  await expect(dialogo.locator('input[name="id"]')).toHaveCount(0);

  await dialogo.getByRole('tab', { name: 'LSD' }).click();
  await expect(dialogo.getByText('Seleccionar Todos')).toBeVisible();
  await dialogo.getByRole('tab', { name: 'Fórmulas' }).click();
  await expect(dialogo.getByText('Fórmula de Unidad')).toBeVisible();
  await page.screenshot({ path: 'test-results/concepto-edicion.png' });

  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toBeHidden();

  await page.getByRole('button', { name: 'Agregar concepto' }).click();
  await dialogo.getByRole('button', { name: 'Aceptar' }).click();
  await expect(dialogo.locator('.form-field-error', { hasText: 'El código es requerido' })).toBeVisible();
  await expect(dialogo.locator('.form-field-error', { hasText: 'El nombre es requerido' })).toBeVisible();
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toBeHidden();
});
