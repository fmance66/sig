import { test, expect } from '@playwright/test';
import { abrirConEmpresa } from './helpers.js';
import { PANTALLAS_MODULOS, PANTALLAS_ADMIN } from '../src/layout/pantallas.js';

// Abre cada pantalla del menú y falla si alguna tira errores de JavaScript o
// de React en consola. Red de seguridad para actualizaciones de librerías.
const IGNORAR = [/Failed to load resource/, /status of 4\d\d/];

test('todas las pantallas abren sin errores en consola', async ({ page }) => {
  test.setTimeout(10 * 60_000);
  const vistas = new Set();
  const pantallas = [...PANTALLAS_MODULOS, ...PANTALLAS_ADMIN].filter(p => {
    if (vistas.has(p.path)) return false;
    vistas.add(p.path);
    return true;
  });

  const errores = [];
  let actual = '';
  page.on('pageerror', e => errores.push(`${actual}: ${e.message}`));
  page.on('console', m => {
    if (m.type() === 'error' && !IGNORAR.some(r => r.test(m.text()))) errores.push(`${actual}: ${m.text()}`);
  });

  await abrirConEmpresa(page);
  for (const p of pantallas) {
    actual = [...p.ruta, p.label].join(' › ');
    await page.keyboard.press('Control+k');
    await page.getByLabel('Buscar pantalla').fill([...p.ruta, p.label].join(' '));
    await page
      .locator('.buscador-pantallas-lista [role=option]')
      .filter({ has: page.locator('.buscador-pantallas-label').getByText(p.label, { exact: true }) })
      .filter({ has: page.locator('.buscador-pantallas-ruta').getByText(p.ruta.join(' › '), { exact: true }) })
      .first()
      .click();
    await expect(page).toHaveURL(url => url.pathname + url.search === p.path);
    await page.waitForTimeout(700);
  }
  expect(errores, errores.join('\n')).toEqual([]);
});
