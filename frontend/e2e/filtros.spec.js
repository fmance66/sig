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

  const botonesAbajo = barra.locator('.filtros-plegables-campos').getByRole('button', { name: /Buscar|Limpiar/ });
  await expect(barra.getByRole('button', { name: /Buscar|Limpiar/ })).toHaveCount(2);
  await expect(botonesAbajo).toHaveCount(0);

  await titulo.click();
  await expect(botonesAbajo).toHaveCount(2);
  await expect(barra.getByRole('button', { name: /Buscar|Limpiar/ })).toHaveCount(2);
  await expect(barra.locator('.filtro-texto-clear').first()).toBeHidden();
  await legajo.fill('123');
  await titulo.click();
  await expect(legajo).toHaveCount(0);
  await expect(titulo).toContainText('1 activo');

  await titulo.click();
  await expect(legajo).toHaveValue('123');
});
