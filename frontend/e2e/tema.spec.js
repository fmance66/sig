import { test, expect } from '@playwright/test';
import { abrirConEmpresa } from './helpers.js';

test('el modo oscuro se aplica en vivo y queda guardado en el usuario', async ({ page }) => {
  await abrirConEmpresa(page);
  const html = page.locator('html');
  const tema = page.locator('link#tema');

  await expect(html).not.toHaveAttribute('data-tema', 'oscuro');
  await page.getByRole('button', { name: 'Modo oscuro' }).click();
  await expect(html).toHaveAttribute('data-tema', 'oscuro');
  await expect(tema).toHaveAttribute('href', /lara-dark-blue/);
  await page.screenshot({ path: 'test-results/tema-oscuro.png' });

  // Sin localStorage: la preferencia tiene que venir de la base.
  await page.evaluate(() => localStorage.removeItem('tema'));
  await page.reload();
  await expect(html).toHaveAttribute('data-tema', 'oscuro');

  await page.getByRole('button', { name: 'Modo claro' }).click();
  await expect(html).not.toHaveAttribute('data-tema', 'oscuro');
  await expect(tema).toHaveAttribute('href', /lara-light-blue/);
});
