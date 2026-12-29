import { test, expect } from '@playwright/test';
import { EMPRESA, irA } from './helpers.js';

test('desde las tarjetas del Inicio se llega a una pantalla y a las estadísticas', async ({ page }) => {
  await page.goto('/');
  await page.locator('.tarjeta', { hasText: EMPRESA }).click();
  await expect(page.locator('.portada-titulo')).toHaveText(EMPRESA);

  await page.locator('.tarjeta', { hasText: 'Sueldos' }).first().click();
  await expect(page.locator('.app-migas-actual')).toHaveText('Sueldos');
  await page.locator('.tarjeta').getByRole('link', { name: 'Empleados activos' }).click();
  await expect(page.locator('.page-title')).toHaveText('Empleados activos');

  await irA(page, 'Sueldos', 'Estadísticas', 'Estadísticas de Sueldos');
  await expect(page.locator('.kpi-card')).toHaveCount(4);
  await irA(page, 'Sueldos', 'Estadísticas generales');
  await expect(page.locator('.modulo-strip-card').first()).toBeVisible();

  await page.locator('.app-migas').getByRole('button', { name: 'Inicio' }).click();
  await expect(page.locator('.portada-titulo')).toHaveText(EMPRESA);
});
