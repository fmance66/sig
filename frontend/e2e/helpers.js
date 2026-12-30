import { expect } from '@playwright/test';

export const EMPRESA = process.env.E2E_EMPRESA || 'Thompson y French S.A.';

export function credenciales() {
  const usuario = process.env.E2E_USUARIO;
  const password = process.env.E2E_PASSWORD;
  if (!usuario || !password) {
    throw new Error('Faltan E2E_USUARIO / E2E_PASSWORD: ver frontend/e2e/README.md');
  }
  return { usuario, password };
}

// La empresa vive solo en memoria (EmpresaContext): cada prueba la elige desde
// la UI, y después navega con clicks; un page.goto la perdería.
export async function abrirConEmpresa(page, empresa = EMPRESA) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Seleccionar empresa' }).click();
  await page.locator('.empresa-item', { hasText: empresa }).click();
  await expect(page.locator('.header-empresa-nombre')).toHaveText(empresa);
}

// irA(page, 'Sueldos', 'Liquidaciones', 'Listado de recibos')
export async function irA(page, modulo, ...menu) {
  const boton = page.locator('.app-sidebar').getByRole('button', { name: modulo, exact: true });
  await boton.click();
  // Viniendo de otro módulo el primer clic retoma la última pantalla; con el módulo activo, va a sus tarjetas.
  await expect(boton).toHaveClass(/active/);
  await boton.click();
  if (!menu.length) return;
  // Las tarjetas muestran juntas todas las pantallas del grupo: los subgrupos intermedios no se ven.
  let tarjetas = page.locator('.tarjetas--grupos .tarjeta');
  if (menu.length > 1) {
    tarjetas = tarjetas.filter({ has: page.getByRole('heading', { name: menu[0], exact: true }) });
  }
  await tarjetas
    .getByRole('link', { name: menu.at(-1), exact: true })
    .first()
    .click();
}

export async function esperarToast(page, texto) {
  await expect(page.locator('.p-toast-message', { hasText: texto }).first()).toBeVisible();
}
