import { test, expect } from '@playwright/test';
import { EMPRESA, irA } from './helpers.js';

// Simula la respuesta del listado: no modifica ninguna empresa real.
test('el Inicio oculta las empresas sin tilde y pone primero la última usada', async ({ page }) => {
  await page.route('**/api/empresas', async route => {
    const respuesta = await route.fetch();
    const json = await respuesta.json();
    json.resultado = json.resultado.map(e => ({ ...e, mostrar_inicio: e.razon_social !== 'Master' }));
    await route.fulfill({ response: respuesta, json });
  });
  await page.goto('/');
  const empresas = page.locator('.tarjetas').first().locator('.tarjeta-titulo');
  await expect(empresas.filter({ hasText: EMPRESA })).toBeVisible();
  await expect(empresas.filter({ hasText: 'Master' })).toHaveCount(0);

  await empresas.filter({ hasText: EMPRESA }).click();
  await page.getByTitle('Cerrar empresa').click();
  await expect(empresas.first()).toHaveText(EMPRESA);

  await page.getByRole('button', { name: /Ver todas/ }).click();
  await expect(empresas.filter({ hasText: 'Master' })).toBeVisible();
});

// Cambia el tilde de una empresa real y lo vuelve a dejar como estaba.
test('el tilde se cambia desde el listado de empresas', async ({ page }) => {
  await page.goto('/');
  await irA(page, 'Configuración', 'Empresas', 'Administrar empresas');
  const tilde = page.getByRole('checkbox', { name: 'Mostrar Master en Inicio' });
  await expect(tilde).toBeAttached();
  const antes = await tilde.isChecked();

  for (const esperado of [!antes, antes]) {
    const guardado = page.waitForResponse(r => r.request().method() === 'PUT' && r.ok());
    await tilde.click();
    expect((await guardado).request().postDataJSON()).toEqual({ mostrar_inicio: esperado });
    await expect(tilde).toBeChecked({ checked: esperado });
  }
});
