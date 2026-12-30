import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// Abre el alta y la cierra sin guardar: no deja comprobantes de prueba en la base.
test('alta de comprobante de compra: validación y datos del proveedor', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'I.V.A.', 'Compras', 'Comprobantes de Compra');

  await page.getByRole('button', { name: 'Nuevo comprobante de compra' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Nuevo comprobante de compra' });
  await expect(dialogo).toBeVisible();

  for (const pestaña of ['Datos', 'Items', 'Importes']) {
    await dialogo.getByRole('tab', { name: pestaña }).click();
  }

  await dialogo.getByRole('button', { name: 'Guardar' }).click();
  for (const mensaje of [
    'Elegí un proveedor',
    'Elegí el tipo',
    'Elegí la letra',
    'Ingresá el punto',
    'Ingresá el número',
  ]) {
    await expect(dialogo.locator('.form-field-error', { hasText: mensaje })).toBeVisible();
  }

  // Al elegir el proveedor se completan los datos de su ficha (pestaña Datos).
  await dialogo.locator('.p-dropdown').first().click();
  await page.locator('.p-dropdown-panel .p-dropdown-item').first().click();
  await expect(dialogo.locator('.form-field-error', { hasText: 'Elegí un proveedor' })).toBeHidden();
  await dialogo.getByRole('tab', { name: 'Datos' }).click();
  await expect(dialogo.locator('input[name="razon_social"]')).not.toHaveValue('');

  await dialogo.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(dialogo).toBeHidden();

  // Un comprobante existente carga su cabecera con la identidad bloqueada.
  await page.locator('.p-datatable-tbody tr:not(.p-datatable-emptymessage)').first().click();
  const existente = page.getByRole('dialog', { name: /Comprobante N°/ });
  await expect(existente.locator('input[name="comprobante"]')).not.toHaveValue('');
  await expect(existente.locator('input[name="comprobante"]')).toBeDisabled();
  await existente.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(existente).toBeHidden();
});
