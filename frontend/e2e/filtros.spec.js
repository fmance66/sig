import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

test('los filtros secundarios van plegados y avisan si hay alguno cargado', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'Sueldos', 'Liquidaciones', 'Listado de recibos');
  const barra = page.locator('.filtros-toolbar');
  const titulo = barra.getByRole('button', { name: /Filtros/ });
  const legajo = barra.locator('input[name="legajo"]');

  await expect(barra.getByText('Período')).toBeVisible();
  await expect(legajo).toHaveCount(0);

  // Buscar y Limpiar viven dentro del panel: plegado no se ven.
  const botones = barra.getByRole('button', { name: /Buscar|Limpiar/ });
  await expect(botones).toHaveCount(0);

  await titulo.click();
  await expect(botones).toHaveCount(2);
  await expect(barra.locator('.filtro-texto-clear').first()).toBeHidden();
  await legajo.fill('123');
  await titulo.click();
  await expect(legajo).toHaveCount(0);
  await expect(titulo).toContainText('1 activo');

  await titulo.click();
  await expect(legajo).toHaveValue('123');
});

// Cada pantalla pide los datos al elegir el período, sin pasar por Buscar.
for (const [menu, url] of [
  [['Sueldos', 'Liquidaciones', 'Listado de recibos'], '/recibos'],
  [['I.V.A.', 'Compras', 'Comprobantes de Compra'], '/comprobantes'],
]) {
  test(`elegir el período busca solo: ${menu.at(-1)}`, async ({ page }) => {
    await abrirConEmpresa(page);
    await irA(page, ...menu);
    const combo = page.locator('.filtros-toolbar .p-dropdown').first();
    await expect(combo).not.toHaveClass(/p-disabled/);
    await combo.click();
    const pedido = page.waitForResponse(r => r.url().includes(url) && /periodo=[^&]/.test(r.url()));
    await page.locator('.p-dropdown-panel .p-dropdown-item').first().click();
    expect((await pedido).ok()).toBe(true);
  });
}
