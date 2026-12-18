import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// Abre el alta y la cierra sin guardar: no deja comprobantes de prueba en la base.
test('abre el alta de un comprobante de compra', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'I.V.A.', 'Compras', 'Comprobantes de Compra');

  await page.getByRole('button', { name: 'Nuevo comprobante de compra' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Nuevo comprobante de compra' });
  await expect(dialogo).toBeVisible();

  for (const pestaña of ['Datos', 'Items', 'Importes']) {
    await dialogo.getByRole('tab', { name: pestaña }).click();
  }

  await dialogo.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(dialogo).toBeHidden();
});
