const { renderToStream } = require('@react-pdf/renderer');
const empresasModel = require('../models/empresas');
const model = require('../models/informesIva');
const { fecha } = require('../pdf/disenoComun');
const { InformeTabularDocument, importe, sumar, col, colImporte } = require('../pdf/informeTabular');

const MODULOS = { COMPRA: 'Compra', VENTA: 'Venta' };

const cantidad = v => Number(v || 0).toLocaleString('es-AR', { maximumFractionDigits: 4 });

// Filas de detalle seguidas por la de totales.
function conTotales(datos, celdas, totales) {
  if (!datos.length) return [];
  return [...datos.map(d => ({ celdas: celdas(d) })), { tipo: 'total', celdas: totales }];
}

// Comprobantes, Rubros y Provincias: misma grilla, cambia por qué se agrupa.
function agrupado(titulo, consulta, encabezado, campo) {
  return async filtro => {
    const datos = await consulta(filtro);
    const importes = ['neto', 'exento', 'nogravado', 'iva', 'total'];
    return {
      titulo,
      columnas: [
        col(encabezado), { ...col('Cant.', 35), derecha: true },
        ...['Neto', 'Exento', 'No Gravado', 'IVA', 'Total'].map(t => colImporte(t, 75)),
      ],
      filas: conTotales(
        datos,
        d => [d[campo], d.comprobantes, ...importes.map(c => importe(d[c]))],
        ['Totales', sumar(datos, 'comprobantes'), ...importes.map(c => importe(sumar(datos, c)))]
      ),
    };
  };
}

// Cada informe trae los mismos datos que su pantalla y los pasa a filas del documento.
const INFORMES = {
  libro: async filtro => {
    const datos = await model.libro(filtro);
    const importes = ['neto', 'nogravado', 'exento', 'iva', 'total'];
    return {
      titulo: 'Libro de IVA',
      horizontal: true,
      columnas: [
        col('Fecha', 55), col('Tipo', 100), col('Comprobante', 90), col('Razón Social'), col('CUIT', 75),
        ...['Neto', 'No Gravado', 'Exento', 'IVA', 'Total'].map(t => colImporte(t, 70)),
      ],
      filas: conTotales(
        datos,
        d => [
          fecha(d.fecha), d.tipo_descripcion || d.tipo, d.comprobante, d.razon_social, d.numero_documento,
          ...importes.map(c => importe(d[c])),
        ],
        ['', '', '', 'Totales', '', ...importes.map(c => importe(sumar(datos, c)))]
      ),
    };
  },

  resumen: async filtro => {
    const datos = await model.resumen(filtro);
    const importes = ['neto', 'iva', 'exento', 'nogravado'];
    return {
      titulo: 'Resumen IVA',
      columnas: [col('Condición IVA'), ...['Neto', 'IVA', 'Exento', 'No Gravado'].map(t => colImporte(t, 90))],
      filas: conTotales(
        datos,
        d => [d.condicion_iva_descripcion, ...importes.map(c => importe(d[c]))],
        ['Totales', ...importes.map(c => importe(sumar(datos, c)))]
      ),
    };
  },

  ddjj: async filtro => {
    const d = await model.ddjj(filtro);
    return {
      titulo: 'Declaración Jurada IVA',
      sinModulo: true,
      subtitulos: ['No incluye retenciones, percepciones ni saldo de libre disponibilidad.'],
      columnas: [col('Concepto'), colImporte('Importe', 120)],
      filas: [
        { celdas: ['Débito Fiscal (Ventas)', importe(d.totalDebitoFiscal)] },
        { celdas: ['Crédito Fiscal (Compras)', importe(d.totalCreditoFiscal)] },
        { tipo: 'total', celdas: ['Saldo Técnico', importe(d.saldoTecnico)] },
      ],
    };
  },

  comprobantes: agrupado('Informe de Comprobantes', model.comprobantes, 'Tipo de Comprobante', 'tipo_descripcion'),
  rubros: agrupado('Informe de Rubros', model.rubros, 'Rubro', 'rubro_descripcion'),
  provincias: agrupado('Informe de Provincias', model.provincias, 'Provincia', 'provincia'),

  items: async filtro => {
    const datos = await model.items(filtro);
    return {
      titulo: 'Informe de Ítems',
      columnas: [
        col('Ítem'), col('Unidad', 60), { ...col('Comprob.', 55), derecha: true },
        { ...col('Cantidad', 70), derecha: true }, colImporte('Importe', 85), colImporte('IVA', 85),
      ],
      filas: conTotales(
        datos,
        d => [d.item_descripcion, d.unidad, d.comprobantes, cantidad(d.cantidad), importe(d.importe), importe(d.iva)],
        ['Totales', '', '', '', importe(sumar(datos, 'importe')), importe(sumar(datos, 'iva'))]
      ),
    };
  },

  'items-por-comprobante': async filtro => {
    const datos = await model.itemsPorComprobante(filtro);
    return {
      titulo: 'Informe de Ítems por Comprobante',
      horizontal: true,
      columnas: [
        col('Fecha', 55), col('Tipo', 100), col('Comprobante', 90), col('Ítem'), col('Unidad', 50),
        { ...col('Cantidad', 60), derecha: true }, colImporte('Precio', 70), { ...col('Alícuota', 50), derecha: true },
        colImporte('Importe', 75), colImporte('IVA', 70),
      ],
      filas: datos.map(d => ({
        celdas: [
          fecha(d.fecha), d.tipo_descripcion, d.comprobante, d.item_descripcion, d.unidad, cantidad(d.cantidad),
          importe(d.precio), d.alicuota != null ? `${cantidad(d.alicuota)}%` : '', importe(d.importe), importe(d.iva),
        ],
      })),
    };
  },
};

// Devuelve null si el informe no tiene datos para esos filtros.
async function streamInformePdf(informe, filtro) {
  const { sinModulo, subtitulos = [], ...documento } = await INFORMES[informe](filtro);
  if (!documento.filas.length) return null;
  const empresa = await empresasModel.getById(filtro.empresa) ?? {};
  const modulo = sinModulo ? null : `Módulo: ${MODULOS[filtro.modulo] || 'Compra y Venta'}`;
  return renderToStream(InformeTabularDocument({
    ...documento,
    empresa,
    subtitulos: [[`Período: ${filtro.periodo}`, modulo].filter(Boolean).join('  |  '), ...subtitulos],
  }));
}

module.exports = { streamInformePdf, INFORMES_PDF: Object.keys(INFORMES) };
