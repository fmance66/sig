import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA, esperarToast } from './helpers.js';

// Código con "/" y espacio a propósito: rompía el PUT antes de 3a594ff.
const CODIGO = 'E2E/PRUEBA 1';

test('alta, modificación y baja de un convenio', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'Configuración', 'Tablas Generales', 'Convenios y Categorías');
  await expect(page.locator('.catalogo-page-title', { hasText: 'Convenios y Categorías' })).toBeVisible();

  const buscador = page.getByPlaceholder('Buscar...');
  const fila = page.locator('.p-datatable-tbody tr', { hasText: CODIGO });
  const dialogo = page.getByRole('dialog');

  // Si quedó de una corrida anterior que falló a mitad de camino.
  await buscador.fill(CODIGO);
  if (await fila.count()) {
    await fila.getByRole('button').last().click();
    await page.getByRole('button', { name: 'Eliminar' }).click();
    await expect(fila).toHaveCount(0);
  }

  await page.getByRole('button', { name: 'Agregar convenio' }).click();
  await dialogo.getByRole('button', { name: 'Aceptar' }).click();
  await expect(dialogo.locator('.form-field-error', { hasText: 'El código es requerido' })).toBeVisible();
  await expect(dialogo.locator('input[name="id"]')).toHaveClass(/p-invalid/);

  await dialogo.locator('input[name="id"]').fill(CODIGO);
  await dialogo.locator('input[name="descripcion"]').fill('Convenio de prueba');
  await dialogo.getByRole('button', { name: 'Aceptar' }).click();
  await esperarToast(page, 'creado');
  await expect(fila).toContainText('Convenio de prueba');

  await fila.locator('.acciones-col').getByRole('button').first().click();
  await expect(dialogo.locator('input[name="id"]')).toBeDisabled();

  // Categorías: se guardan por separado, sin el Aceptar del convenio.
  await dialogo.getByRole('tab', { name: 'Categorías' }).click();
  await dialogo.getByRole('button', { name: 'Agregar categoría' }).click();
  await dialogo.locator('input[name="id"]').fill('CAT/1');
  await dialogo.locator('input[name="descripcion"]').fill('Categoría de prueba');
  await dialogo.getByRole('button', { name: 'Agregar categoría' }).click();
  await esperarToast(page, 'Categoría agregada');
  const categoria = dialogo.locator('.p-datatable-tbody tr', { hasText: 'CAT/1' });
  await categoria.getByRole('button').last().click();
  await page.getByRole('button', { name: 'Eliminar' }).click();
  await esperarToast(page, 'Categoría eliminada');
  await expect(categoria).toHaveCount(0);
  await dialogo.getByRole('tab', { name: 'Convenio' }).click();

  await dialogo.locator('input[name="descripcion"]').fill('Convenio de prueba modificado');
  await dialogo.getByRole('button', { name: 'Aceptar' }).click();
  await esperarToast(page, 'actualizado');
  await expect(fila).toContainText('Convenio de prueba modificado');

  await fila.getByRole('button').last().click();
  await page.getByRole('button', { name: 'Eliminar' }).click();
  await esperarToast(page, 'eliminado');
  await expect(fila).toHaveCount(0);
});
