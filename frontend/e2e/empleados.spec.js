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
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toBeHidden();

  const menubar = page.locator('.app-menubar');
  await menubar.getByRole('menuitem', { name: 'Empleados', exact: true }).click();
  await menubar.getByRole('menuitem', { name: 'Empleados inactivos', exact: true }).click();
  await expect(page.locator('.page-title')).toContainText('Empleados inactivos');
  await expect(filas.first()).toBeVisible();
});
