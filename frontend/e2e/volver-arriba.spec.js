import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

test('en una página larga aparece el botón para volver arriba', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await abrirConEmpresa(page);
  await irA(page, 'Configuración', 'Tablas Generales', 'Convenios y categorías');
  await expect(page.locator('.catalogo-page-title', { hasText: 'Convenios y categorías' })).toBeVisible();
  const contenido = page.locator('.app-content');
  const boton = page.getByRole('button', { name: 'Volver arriba' });
  await expect(boton).toHaveCount(0);

  // Alto forzado: la prueba no depende de cuántos registros haya cargados.
  await contenido.evaluate(el => {
    el.firstElementChild.style.minHeight = '2000px';
    el.scrollTo(0, 900);
  });
  await expect(boton).toBeVisible();
  if (process.env.CAPTURA) await page.screenshot({ path: process.env.CAPTURA });
  await boton.click();
  await expect.poll(() => contenido.evaluate(el => el.scrollTop)).toBe(0);
  await expect(boton).toHaveCount(0);
});
