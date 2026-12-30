import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// Solo lectura: abre un diseño existente y valida el alta de un parámetro sin guardarlo.
test('diseño de libro: abre un formulario y valida el parámetro', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'Sueldos', 'Informes', 'Diseño de Recibos y Libro', 'Diseño de Libro de Sueldos');

  const filas = page.locator('.p-datatable-tbody tr:not(.p-datatable-emptymessage)');
  // El formato fijo no usa parámetros: se prueba con una sección del motor de cajas.
  await expect(filas.filter({ hasText: 'LIBRO_ART_52' }).locator('.p-checkbox')).toBeVisible();
  const nombre = 'CABECERA';
  const fila = filas.filter({ has: page.getByRole('cell', { name: nombre, exact: true }) }).first();
  await expect(fila.locator('.p-checkbox')).toHaveCount(0);

  await fila.locator('.acciones-col button').first().click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo.locator('input[name="nombre"]')).toHaveValue(nombre);

  await dialogo.getByRole('button', { name: 'Nuevo parámetro' }).click();
  await dialogo.getByRole('button', { name: 'Agregar' }).click();
  await expect(dialogo.locator('.form-field-error', { hasText: 'El parámetro es requerido' })).toBeVisible();
  await dialogo.locator('.sub-form').getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo.getByRole('button', { name: 'Nuevo parámetro' })).toBeVisible();

  // El diseño también valida sus campos obligatorios.
  await dialogo.locator('input[name="nombre"]').fill('');
  await dialogo.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialogo.locator('.form-field-error', { hasText: 'El nombre es requerido' })).toBeVisible();

  await dialogo.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(dialogo).toBeHidden();
});
