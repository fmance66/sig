import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// Solo lectura: abre una ficha y la cierra sin guardar.
test('lista empleados activos e inactivos y abre una ficha', async ({ page }) => {
  await abrirConEmpresa(page);
  await irA(page, 'Sueldos', 'Empleados', 'Empleados activos');
  await expect(page.locator('.page-title')).toContainText('Empleados activos');

  const filas = page.locator('.p-datatable-tbody tr:not(.p-datatable-emptymessage)');
  await expect(filas.first()).toBeVisible();

  await filas.first().getByRole('button').first().click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo.locator('input[name="apellido"]')).not.toHaveValue('');
  await dialogo.getByRole('tab', { name: 'Convenio' }).click();
  const campo = nombre =>
    dialogo
      .locator('.form-field')
      .filter({ has: page.getByText(nombre, { exact: true }) })
      .locator('.p-dropdown');
  await expect(campo('Convenio')).toBeVisible();
  await expect(campo('Categoría')).toBeVisible();
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toBeHidden();

  // Alta vacía desde otra pestaña: vuelve a "Empleado" con los errores marcados, sin guardar.
  await page.getByRole('button', { name: 'Agregar empleado' }).click();
  await dialogo.getByRole('tab', { name: 'Convenio' }).click();
  await dialogo.getByRole('button', { name: 'Aceptar' }).click();
  await expect(dialogo.locator('.form-field-error', { hasText: 'El legajo es requerido' })).toBeVisible();
  await expect(dialogo.locator('.form-field-error', { hasText: 'El apellido es requerido' })).toBeVisible();
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toBeHidden();

  await irA(page, 'Sueldos', 'Empleados', 'Empleados inactivos');
  await expect(page.locator('.page-title')).toContainText('Empleados inactivos');
  await expect(filas.first()).toBeVisible();
});
