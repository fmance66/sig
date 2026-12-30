import { test, expect } from '@playwright/test';
import { abrirConEmpresa, irA } from './helpers.js';

// [módulo, opción del menú, ruta del PDF, consulta que carga la grilla]
const INFORMES = [
  ['Contabilidad', 'Mayor de Cuentas', 'mayor-cuentas'],
  ['Contabilidad', 'Balance General', 'balance-general'],
  ['Contabilidad', 'Balance de Sumas y Saldos', 'balance-sumas-saldos'],
  ['Contabilidad', 'Libro Diario', 'libro-diario', '/contabilidad/asientos?'],
  ['Contabilidad', 'Libro Diario Acumulado', 'libro-diario-acumulado'],
  ['Contabilidad', 'Libro de Centros de Costo', 'libro-centros-costo'],
  ['Contabilidad', 'Balance de Centros de Costo', 'balance-centros-costo'],
  ['I.V.A.', 'Libro de IVA', 'libro'],
  ['I.V.A.', 'Resumen IVA', 'resumen'],
  ['I.V.A.', 'Declaración Jurada IVA', 'ddjj'],
  ['I.V.A.', 'Informe de Comprobantes', 'comprobantes'],
  ['I.V.A.', 'Informe de Rubros', 'rubros'],
  ['I.V.A.', 'Informe de Provincias', 'provincias'],
  ['I.V.A.', 'Informe de Ítems', 'items'],
  ['I.V.A.', 'Informe de Ítems por Comprobante', 'items-por-comprobante'],
];

for (const [modulo, menu, informe, consulta = `/informes/${informe}?`] of INFORMES) {
  test(`descarga el PDF de ${menu}`, async ({ page }) => {
    // Se captura la dirección en vez de abrir la pestaña: Chromium sin ventana no muestra PDF.
    await page.addInitScript(() => {
      globalThis.open = url => {
        globalThis.urlAbierta = url;
        return null;
      };
    });
    await abrirConEmpresa(page);
    const respuesta = page.waitForResponse(r => r.url().includes(consulta));
    await irA(page, modulo, 'Informes', menu);
    const { resultado } = await (await respuesta).json();

    const boton = page.getByRole('button', { name: 'Descargar PDF' });
    // Sin datos (ej. empresa sin centros de costo) no hay nada para exportar.
    if (Array.isArray(resultado) && !resultado.length) {
      await expect(boton).toBeDisabled();
      return;
    }
    await boton.click();
    const url = await page.evaluate(() => globalThis.urlAbierta);
    expect(url).toContain(`/informes/${informe}/pdf?`);
    const pdf = await page.request.get(url);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()['content-type']).toContain('application/pdf');
  });
}
