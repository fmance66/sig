const React = require('react');
const { Document, renderToStream } = require('@react-pdf/renderer');
const pool = require('../config/db');
const recibosModel = require('../models/recibos');
const familiaresModel = require('../models/familiares');
const { paginasRecibo: paginasReciboInterprete } = require('../pdf/reciboInterprete');
const { paginasLibro: paginasLibroInterprete, SECCION_IDS: LIBRO_SECCION_IDS } = require('../pdf/libroInterprete');
const { paginasLibro: paginasLibroArt52 } = require('../pdf/libroArt52');
const { paginasRecibo: paginasReciboLey27802 } = require('../pdf/reciboLey27802');
const { paginasRecibo: paginasReciboIprofesional } = require('../pdf/reciboIprofesional');

const h = React.createElement;

// Motores de layout fijo (sin cajas x/y) disponibles, indexados por sld_formulario_recibo.modelo_fijo.
const MOTORES_FIJOS = {
  LEY_27802: paginasReciboLey27802,
  IPROFESIONAL: paginasReciboIprofesional,
};

// Diseño usado para el PDF de recibo — cada empresa tiene varios diseños guardados
// (RECIBO, RECIBO_A4, RECIBO_FIX, HUSARES_4122, RECIBO_LEY_27802, RECIBO_IPROFESIONAL...)
// y se usa el que esté marcado `activo` (ver sld_formulario_recibo_activo_uk — a lo sumo
// uno por empresa, se cambia desde "Diseño de Recibos de Sueldo" en el frontend). Si el
// diseño activo tiene `modelo_fijo` seteado, no se interpreta con el motor de cajas x/y:
// se arma con el layout fijo correspondiente (ver MOTORES_FIJOS) — ninguno de los dos
// admite personalización por empresa, así que no usan sld_formulario_recibo_parametro.
async function cargarDisenoRecibo(empresa) {
  const { rows: formularioRows } = await pool.query(
    'SELECT * FROM sld_formulario_recibo WHERE empresa = $1 AND activo', [empresa]
  );
  const formulario = formularioRows[0];
  if (!formulario) return { formulario: undefined, parametros: [] };
  const { rows: parametros } = await pool.query(
    'SELECT * FROM sld_formulario_recibo_parametro WHERE formulario = $1 ORDER BY orden NULLS LAST, parametro', [formulario.id]
  );
  return { formulario, parametros };
}

// Un mismo lote de recibos puede mezclar empresas con distinto diseño activo (algunas
// con el motor de cajas x/y, otras con alguno de los formatos fijos) — se arman las
// páginas de cada motor por separado y se combinan en un único <Document>, en vez de
// generar varios PDFs. El orden de los conceptos dentro de cada motor no se toca; entre
// motores, primero van los recibos del motor de cajas y después los de cada formato fijo
// (en el orden de MOTORES_FIJOS).
async function streamRecibosPdf(recibos) {
  const disenoPorEmpresa = new Map();
  const bundlesInterprete = [];
  const bundlesPorMotorFijo = new Map(Object.keys(MOTORES_FIJOS).map(k => [k, []]));
  for (const r of recibos) {
    const recibo = await recibosModel.getHeader(r.periodo, r.empleado, r.numero);
    const conceptos = await recibosModel.listConceptos(r.periodo, r.empleado, r.numero);
    const empresa = recibo.empresa_id;
    if (!disenoPorEmpresa.has(empresa)) {
      disenoPorEmpresa.set(empresa, await cargarDisenoRecibo(empresa));
    }
    const diseno = disenoPorEmpresa.get(empresa);
    const modeloFijo = diseno.formulario?.modelo_fijo;
    if (modeloFijo && bundlesPorMotorFijo.has(modeloFijo)) {
      bundlesPorMotorFijo.get(modeloFijo).push({ recibo, conceptos });
    } else {
      bundlesInterprete.push({ recibo, conceptos, diseno });
    }
  }
  const paginas = bundlesInterprete.length ? [...paginasReciboInterprete(bundlesInterprete)] : [];
  for (const [modelo, paginasFn] of Object.entries(MOTORES_FIJOS)) {
    const bundles = bundlesPorMotorFijo.get(modelo);
    if (bundles.length) paginas.push(...await paginasFn(bundles));
  }
  return renderToStream(h(Document, null, ...paginas));
}

// El libro se arma con el formato fijo que la empresa tenga activo; si no tiene ninguno,
// con las secciones de cajas x/y (CABECERA, EMPLEADO...), que se combinan por nombre.
async function cargarDisenoLibro(empresa) {
  const { rows: fijoRows } = await pool.query(
    'SELECT modelo_fijo FROM sld_formulario_libro WHERE empresa = $1 AND activo AND modelo_fijo IS NOT NULL', [empresa]
  );
  if (fijoRows.length) return { modeloFijo: fijoRows[0].modelo_fijo };
  const secciones = {};
  for (const nombre of LIBRO_SECCION_IDS) {
    const { rows: formularioRows } = await pool.query(
      'SELECT * FROM sld_formulario_libro WHERE empresa = $1 AND nombre = $2', [empresa, nombre]
    );
    const formulario = formularioRows[0];
    if (!formulario) continue;
    const { rows: parametros } = await pool.query(
      'SELECT * FROM sld_formulario_libro_parametro WHERE formulario = $1 ORDER BY orden NULLS LAST, parametro', [formulario.id]
    );
    secciones[nombre] = { formulario, parametros };
  }
  return { secciones };
}

async function streamLibroPdf(recibos) {
  const disenoPorEmpresa = new Map();
  const bundles = [];
  for (const r of recibos) {
    const recibo = await recibosModel.getHeader(r.periodo, r.empleado, r.numero);
    const conceptos = await recibosModel.listConceptos(r.periodo, r.empleado, r.numero);
    const familiares = await familiaresModel.listByEmpleado(r.empleado);
    const empresa = recibo.empresa_id;
    if (!disenoPorEmpresa.has(empresa)) {
      disenoPorEmpresa.set(empresa, await cargarDisenoLibro(empresa));
    }
    bundles.push({ recibo, conceptos, familiares, diseno: disenoPorEmpresa.get(empresa) });
  }
  const paginas = [
    ...paginasLibroInterprete(bundles.filter(b => !b.diseno.modeloFijo)),
    ...await paginasLibroArt52(bundles.filter(b => b.diseno.modeloFijo === 'ART_52')),
  ];
  return renderToStream(h(Document, null, ...paginas));
}

module.exports = { streamRecibosPdf, streamLibroPdf };
