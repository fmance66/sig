-- El diseño RECIBO_A4 de ICP llega del sistema anterior con dos diseños mezclados: uno con
-- títulos celestes (TITULO_*) y otro con títulos grises (*_LABEL), dibujados uno encima del
-- otro. Se deja solo el gris, sin líneas repetidas ni textos superpuestos, y sin borde en el logo.
-- Se reconoce por tener los dos juegos de títulos: los RECIBO_A4 de las demás empresas no se tocan.
BEGIN;

CREATE TEMP TABLE recibo_mezclado ON COMMIT DROP AS
SELECT f.id
  FROM sld_formulario_recibo f
 WHERE f.nombre = 'RECIBO_A4'
   AND EXISTS (SELECT 1 FROM sld_formulario_recibo_parametro p WHERE p.formulario = f.id AND p.parametro = 'TITULO_LEGAJO')
   AND EXISTS (SELECT 1 FROM sld_formulario_recibo_parametro p WHERE p.formulario = f.id AND p.parametro = 'LEGAJO_LABEL');

-- Campos repetidos del diseño celeste y recuadros que duplican líneas.
DELETE FROM sld_formulario_recibo_parametro
 WHERE formulario IN (SELECT id FROM recibo_mezclado)
   AND parametro IN (
     'TITULO_LEGAJO', 'TITULO_NOMBRE', 'TITULO_CUIL', 'TITULO_LIQUIDACION', 'TITULO_CONVENIO',
     'TITULO_FECHA_INGRESO', 'TITULO_SUELDO_JORNAL', 'TITULO_OBRA_SOCIAL', 'TITULO_TAREA',
     'TITULO_ULTIMO_DEPOSITO', 'TITULO_CONCEPTO_CODIGO', 'TITULO_CONCEPTO', 'TITULO_UNIDAD',
     'TITULO_IMPORTE_REMUNERATIVO', 'TITULO_IMPORTE_NO_REMUNERATIVO', 'TITULO_IMPORTE_DESCUENTO',
     'TITULO_SUBTOTALES', 'TITULO_SUELDO_NETO',
     'EMPLEADO_SUELDO', 'FECHA_DEPOSITO', 'PERIODO_DEPOSITO', 'BANCO_DEPOSITO', 'SUELDO_LETRA',
     'CODIGO_CONCEPTO', 'DESCRIPCION_CONCEPTO', 'IMPORTE_REMUNERATIVO',
     'IMPORTE_NO_REMUNERATIVO', 'IMPORTE_DESCUENTO',
     'BOX_RECIBO', 'BOX_TRANSP_MEDIO', 'BOX_TAREA', 'BOX_CONCEPTOS', 'BOX_ENCABEZADO'
   );

UPDATE sld_formulario_recibo_parametro
   SET border_color = NULL
 WHERE formulario IN (SELECT id FROM recibo_mezclado) AND parametro = 'EMPRESA_LOGO';

-- Títulos: todos con fondo gris, borde negro y la misma letra.
UPDATE sld_formulario_recibo_parametro p
   SET x = v.x, y = v.y, ancho = v.ancho, alto = v.alto, alignment = v.alineacion,
       font = 'ARIAL|BOLD|' || v.letra || '|0,0,0',
       border_color = '0,0,0', background_color = '225,225,225'
  FROM (VALUES
    ('LEGAJO_LABEL',            0.0,  3.7,  3.0, 0.6, 'CENTER', '10.0'),
    ('APELLIDO_NOMBRE_LABEL',   3.0,  3.7,  7.0, 0.6, 'CENTER', '10.0'),
    ('CUIL_LABEL',             10.0,  3.7,  4.0, 0.6, 'CENTER', '10.0'),
    ('ANTIGUEDAD_LABEL',       10.0,  6.1,  4.0, 0.6, 'CENTER', '10.0'),
    ('TAREA_LABEL',            14.0,  6.1,  5.0, 0.6, 'CENTER', '10.0'),
    ('TITULO_FECHA_DE_PAGO',   10.0,  7.3,  4.0, 0.6, 'CENTER', '10.0'),
    ('TITULO_LUGAR_DE_PAGO',   14.0,  7.3,  5.0, 0.6, 'CENTER', '10.0'),
    ('CODIGO_LABEL',            0.0,  9.0,  1.3, 0.6, 'CENTER', '10.0'),
    ('CONCEPTO_LABEL',          1.3,  9.0,  6.5, 0.6, 'CENTER', '10.0'),
    ('UNIDAD_LABEL',            7.8,  9.0,  2.2, 0.6, 'CENTER', '10.0'),
    ('REMUNERATIVO_LABEL',     10.0,  9.0,  3.0, 0.6, 'CENTER', '10.0'),
    ('NO_REMUNERATIVO_LABEL',  13.0,  9.0,  3.0, 0.6, 'CENTER', '9.0'),
    ('DESCUENTO_LABEL',        16.0,  9.0,  3.0, 0.6, 'CENTER', '10.0'),
    ('SUBTOTALES_LABEL',        0.0, 21.8, 10.0, 0.8, 'RIGHT',  '11.0'),
    ('CONTRIBUCIONES_LABEL',    0.0, 22.6,  7.0, 0.8, 'RIGHT',  '11.0'),
    ('SUELDO_NETO_LABEL',      10.0, 22.6,  6.0, 0.8, 'RIGHT',  '12.0')
  ) AS v (parametro, x, y, ancho, alto, alineacion, letra)
 WHERE p.formulario IN (SELECT id FROM recibo_mezclado) AND p.parametro = v.parametro;

-- Datos: posición sin superposiciones.
UPDATE sld_formulario_recibo_parametro p
   SET x = v.x, y = v.y, ancho = v.ancho, alto = v.alto, border_color = v.borde
  FROM (VALUES
    ('ANTIGUEDAD',             10.0,  6.7,  4.0, 0.6, '0,0,0'),
    ('TAREA',                  14.0,  6.7,  5.0, 0.6, '0,0,0'),
    ('CODIGO',                  0.0,  9.8,  1.3, 0.6, NULL),
    ('CONCEPTO',                1.3,  9.8,  6.5, 0.6, NULL),
    ('REMUNERATIVO',           10.0,  9.8,  3.0, 0.6, NULL),
    ('NO_REMUNERATIVO',        13.0,  9.8,  3.0, 0.6, NULL),
    ('DESCUENTO',              16.0,  9.8,  3.0, 0.6, NULL),
    ('TOTAL_CONTRIBUCIONES',    7.0, 22.6,  3.0, 0.8, '0,0,0'),
    ('BOX_PIE',                 0.0, 21.8, 19.0, 5.9, '0,0,0'),
    ('CONTRIBUCIONES_TEXTO',    0.2, 23.5,  9.6, 3.1, NULL),
    ('OBSERVACIONES',          10.2, 23.5,  8.6, 1.0, NULL),
    ('FIRMA',                  12.0, 24.6,  6.0, 2.0, '192,192,192')
  ) AS v (parametro, x, y, ancho, alto, borde)
 WHERE p.formulario IN (SELECT id FROM recibo_mezclado) AND p.parametro = v.parametro;

-- El lugar de pago es largo para una columna de 5 cm.
UPDATE sld_formulario_recibo_parametro
   SET font = 'ARIAL|PLAIN|7.5|0,0,0'
 WHERE formulario IN (SELECT id FROM recibo_mezclado) AND parametro = 'LUGAR_PAGO';

UPDATE sld_formulario_recibo_parametro
   SET font = 'ARIAL|BOLD|12.0|0,0,0'
 WHERE formulario IN (SELECT id FROM recibo_mezclado) AND parametro = 'SUELDO_NETO';

-- Una sola leyenda de recibo, con la constancia de entrega del duplicado.
UPDATE sld_formulario_recibo_parametro
   SET texto = 'CONTRIBUCIONES_TEXTO. Recibí conforme la suma de pesos: SUELDO_LETRA en concepto de mis haberes correspondientes al período indicado y según la presente liquidación, dejando constancia de haber recibido un duplicado de este recibo.'
 WHERE formulario IN (SELECT id FROM recibo_mezclado) AND parametro = 'CONTRIBUCIONES_TEXTO';

COMMIT;
