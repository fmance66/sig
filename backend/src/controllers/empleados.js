const Empleado = require('../models/empleados');

// Clave foránea de sld_empleado → qué dato del formulario no existe en su tabla.
const REFERENCIAS = {
  sld_empleado_convenio_categoria_fkey: 'La categoría no existe en el convenio elegido',
  sld_empleado_empresa_fkey: 'La empresa no existe',
  sld_empleado_grupo_de_conceptos_fkey: 'El grupo de conceptos no existe',
  sld_empleado_moneda_fkey: 'La moneda no existe',
  sld_empleado_obra_social_fkey: 'La obra social no existe',
  sld_empleado_proyecto_fkey: 'El proyecto no existe',
  sld_empleado_sindicato_fkey: 'El sindicato no existe',
};

function mensajeDatoInvalido(err) {
  if (err.code === '23503') return REFERENCIAS[err.constraint] ?? 'Uno de los códigos ingresados no existe';
  // Postgres no informa la columna, solo el tipo: "value too long for type character varying(20)".
  if (err.code === '22001') {
    const largo = /\((\d+)\)/.exec(err.message)?.[1];
    return `Uno de los datos supera el largo permitido${largo ? ` (${largo} caracteres)` : ''}`;
  }
  return null;
}

async function list(req, res) {
  try {
    const data = await Empleado.list({ empresa: req.query.empresa, estado: req.query.estado });
    res.json({ estado: 'ok', registros: data.length, resultado: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ estado: 'error', mensaje: 'Error al obtener empleados' });
  }
}

async function listConvenios(req, res) {
  try {
    const data = await Empleado.listConvenios();
    res.json({ estado: 'ok', registros: data.length, resultado: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ estado: 'error', mensaje: 'Error al obtener convenios' });
  }
}

async function listCategorias(req, res) {
  try {
    const data = await Empleado.listCategorias();
    res.json({ estado: 'ok', registros: data.length, resultado: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ estado: 'error', mensaje: 'Error al obtener categorías' });
  }
}

async function getOne(req, res) {
  try {
    const data = await Empleado.getById(req.params.id);
    if (!data) return res.status(404).json({ estado: 'error', mensaje: 'Empleado no encontrado' });
    res.json({ estado: 'ok', resultado: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ estado: 'error', mensaje: 'Error al obtener empleado' });
  }
}

async function create(req, res) {
  try {
    if (!req.body.legajo) return res.status(400).json({ estado: 'error', mensaje: 'legajo es requerido' });
    const data = await Empleado.create(req.body);
    res.status(201).json({ estado: 'ok', data });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ estado: 'error', mensaje: 'Ya existe un empleado con ese legajo en esta empresa' });
    const mensaje = mensajeDatoInvalido(err);
    if (mensaje) return res.status(400).json({ estado: 'error', mensaje });
    console.error(err);
    res.status(500).json({ estado: 'error', mensaje: 'Error al crear empleado' });
  }
}

async function update(req, res) {
  try {
    const data = await Empleado.update(req.params.id, req.body);
    if (!data) return res.status(404).json({ estado: 'error', mensaje: 'Empleado no encontrado' });
    res.json({ estado: 'ok', resultado: data });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ estado: 'error', mensaje: 'Ya existe un empleado con ese legajo en esta empresa' });
    const mensaje = mensajeDatoInvalido(err);
    if (mensaje) return res.status(400).json({ estado: 'error', mensaje });
    console.error(err);
    res.status(500).json({ estado: 'error', mensaje: 'Error al actualizar empleado' });
  }
}

async function remove(req, res) {
  try {
    const ok = await Empleado.remove(req.params.id);
    if (!ok) return res.status(404).json({ estado: 'error', mensaje: 'Empleado no encontrado' });
    res.json({ estado: 'ok', mensaje: 'Empleado eliminado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ estado: 'error', mensaje: 'Error al eliminar empleado' });
  }
}

module.exports = { list, listConvenios, listCategorias, getOne, create, update, remove };
