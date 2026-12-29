import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// No llega a la base: intercepta el guardado y mira qué se envía.
test('modificar una empresa no pisa la clave de mail guardada', async ({ page }) => {
  let enviado;
  await page.route('**/api/empresas/*', async route => {
    if (route.request().method() !== 'PUT') return route.continue();
    enviado = route.request().postDataJSON();
    return route.fulfill({ json: { estado: 'ok', resultado: enviado } });
  });
  await abrirConEmpresa(page);
  await irA(page, 'Configuración', 'Empresas', 'Administrar empresas');
  await page.locator('.acciones-col button').first().click();
  await page.getByRole('dialog').getByLabel('Mostrar en Inicio').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Aceptar' }).click();
  await expect.poll(() => enviado).toBeTruthy();
  expect(enviado.mostrar_inicio).toBe(false);
  expect(enviado).not.toHaveProperty('mail_password');
});

test('el menú arranca contraído y recuerda si se lo deja abierto', async ({ page }) => {
  const menu = page.locator('.app-sidebar');
  await page.goto('/');
  await expect(menu).toHaveClass(/colapsado/);
  await menu.getByRole('button', { name: 'Expandir menú' }).click();
  await page.reload();
  await expect(menu).toBeVisible();
  await expect(menu).not.toHaveClass(/colapsado/);
});

test('al elegir empresa aparecen los módulos', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.module-btn', { hasText: 'Sueldos' })).toHaveCount(0);

  await abrirConEmpresa(page);
  await expect(page.locator('.module-btn', { hasText: 'Sueldos' })).toBeVisible();

  await page.getByTitle('Cerrar empresa').click();
  await expect(page.getByRole('button', { name: 'Seleccionar empresa' })).toBeVisible();
});
