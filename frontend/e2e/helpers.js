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
  const menuLateral = page.locator('.app-sidebar');
  // El menú arranca contraído, sin el árbol.
  const expandir = menuLateral.getByRole('button', { name: 'Expandir menú' });
  if (await expandir.isVisible()) await expandir.click();
  const boton = menuLateral.locator('.module-btn', { hasText: modulo });
  if (!(await boton.getAttribute('class')).includes('active')) await boton.click();
  const arbol = menuLateral.locator('.menu-modulo.activo');
  for (const [i, label] of menu.entries()) {
    const esHoja = i === menu.length - 1;
    const opcion = arbol.locator(esHoja ? '.menu-item' : '.menu-grupo', { hasText: label });
    const exacta = opcion.filter({ has: page.getByText(label, { exact: true }) }).first();
    if (!esHoja && (await exacta.getAttribute('aria-expanded')) === 'true') continue;
    await exacta.click();
  }
}

export async function esperarToast(page, texto) {
  await expect(page.locator('.p-toast-message', { hasText: texto }).first()).toBeVisible();
}
