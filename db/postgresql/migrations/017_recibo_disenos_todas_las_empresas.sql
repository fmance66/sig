-- El diseño RECIBO (A5 x 2) de ICP llega del sistema anterior con el mismo problema que tenía su
-- RECIBO_A4 (ver 016): un diseño con títulos celestes (TITULO_*) y otro con títulos grises
-- (*_LABEL), dibujados uno encima del otro. Se deja solo el gris.
-- Se reconoce por tener los dos juegos de títulos: los RECIBO de las demás empresas no se tocan.
BEGIN;

CREATE TEMP TABLE recibo_mezclado ON COMMIT DROP AS
SELECT f.id
  FROM sld_formulario_recibo f
 WHERE f.nombre = 'RECIBO'
   AND EXISTS (SELECT 1 FROM sld_formulario_recibo_parametro p WHERE p.formulario = f.id AND p.parametro = 'TITULO_LEGAJO')
   AND EXISTS (SELECT 1 FROM sld_formulario_recibo_parametro p WHERE p.formulario = f.id AND p.parametro = 'LEGAJO_LABEL');

-- Campos repetidos del diseño celeste y recuadros que duplican líneas.
DELETE FROM sld_formulario_recibo_parametro
 WHERE formulario IN (SELECT id FROM recibo_mezclado)
   AND parametro IN (
     'TITULO_DIRECCION', 'TITULO_LOCALIDAD', 'TITULO_CUIT',
     'TITULO_LEGAJO', 'TITULO_NOMBRE', 'TITULO_CUIL', 'TITULO_LIQUIDACION', 'TITULO_CONVENIO',
     'TITULO_FECHA_INGRESO', 'TITULO_FECHA_EGRESO', 'TITULO_SUELDO_JORNAL', 'TITULO_OBRA_SOCIAL',
     'TITULO_OBRA_SOCIAL_AUX_1', 'TITULO_OBRA_SOCIAL_AUX_2', 'TITULO_TAREA', 'TITULO_TAREA_AUX',
     'TITULO_ULTIMO_DEPOSITO', 'TITULO_CONCEPTO_CODIGO', 'TITULO_CONCEPTO', 'TITULO_UNIDAD',
     'TITULO_IMPORTE_REMUNERATIVO', 'TITULO_IMPORTE_NO_REMUNERATIVO', 'TITULO_IMPORTE_DESCUENTO',
     'TITULO_SUBTOTALES', 'TITULO_SUELDO_NETO',
     'EMPLEADO_SUELDO', 'OBRA_SOCIAL_AUX_1', 'OBRA_SOCIAL_AUX_2', 'TAREA_AUX',
     'FECHA_DEPOSITO', 'PERIODO_DEPOSITO', 'BANCO_DEPOSITO', 'SUELDO_LETRA',
     'CODIGO_CONCEPTO', 'DESCRIPCION_CONCEPTO', 'IMPORTE_REMUNERATIVO',
     'IMPORTE_NO_REMUNERATIVO', 'IMPORTE_DESCUENTO',
     'BOX_RECIBO', 'BOX_TRANSP_MEDIO', 'BOX_TAREA', 'BOX_CONCEPTOS', 'BOX_ENCABEZADO'
   );

-- Títulos: todos con fondo gris, borde negro y la misma letra.
UPDATE sld_formulario_recibo_parametro p
   SET x = v.x, y = v.y, ancho = v.ancho, alto = v.alto, alignment = v.alineacion,
       font = 'ARIAL|BOLD|' || v.letra || '|0,0,0',
       border_color = '0,0,0', background_color = '225,225,225'
  FROM (VALUES
    ('ANTIGUEDAD_LABEL',        7.5,  4.1,   2.6, 0.4,  'CENTER', '8.0'),
    ('TAREA_LABEL',            10.1,  4.1,   3.7, 0.4,  'CENTER', '8.0'),
    ('ULTIMO_DEPOSITO_LABEL',   0.0,  4.9,   6.9, 0.4,  'CENTER', '8.0'),
    ('TITULO_FECHA_DE_PAGO',    6.9,  4.9,   2.3, 0.4,  'CENTER', '8.0'),
    ('TITULO_LUGAR_DE_PAGO',    9.2,  4.9,   4.6, 0.4,  'CENTER', '8.0'),
    ('CODIGO_LABEL',            0.0,  6.0,   0.9, 0.45, 'CENTER', '7.0'),
    ('CONCEPTO_LABEL',          0.9,  6.0,   5.1, 0.45, 'CENTER', '7.0'),
    ('UNIDAD_LABEL',            6.0,  6.0,   1.5, 0.45, 'CENTER', '7.0'),
    ('REMUNERATIVO_LABEL',      7.5,  6.0,   2.1, 0.45, 'CENTER', '7.0'),
    ('NO_REMUNERATIVO_LABEL',   9.6,  6.0,   2.1, 0.45, 'CENTER', '6.5'),
    ('DESCUENTO_LABEL',        11.7,  6.0,   2.1, 0.45, 'CENTER', '7.0'),
    ('SUBTOTALES_LABEL',        0.0, 16.45,  7.5, 0.5,  'RIGHT',  '9.0'),
    ('CONTRIBUCIONES_LABEL',    0.0, 16.95,  5.4, 0.5,  'RIGHT',  '9.0'),
    ('SUELDO_NETO_LABEL',       7.5, 16.95,  4.2, 0.5,  'RIGHT',  '10.0')
  ) AS v (parametro, x, y, ancho, alto, alineacion, letra)
 WHERE p.formulario IN (SELECT id FROM recibo_mezclado) AND p.parametro = v.parametro;

-- Datos: posición sin superposiciones.
UPDATE sld_formulario_recibo_parametro p
   SET x = v.x, y = v.y, ancho = v.ancho, alto = v.alto, border_color = v.borde
  FROM (VALUES
    ('EMPRESA_CUIT',            1.75, 1.0,   5.0, 0.4,  NULL),
    ('EMPRESA_DIRECCION',       1.75, 1.4,   8.5, 0.4,  NULL),
    ('EMPRESA_LOCALIDAD',       1.75, 1.8,   8.5, 0.4,  NULL),
    ('ANTIGUEDAD',              7.5,  4.5,   2.6, 0.4,  '0,0,0'),
    ('TAREA',                  10.1,  4.5,   3.7, 0.4,  '0,0,0'),
    ('ULTIMO_DEPOSITO',         0.0,  5.3,   6.9, 0.4,  NULL),
    ('BOX_ULTIMO_DEPOSITO',     0.0,  5.3,   6.9, 0.4,  '0,0,0'),
    ('FECHA_PAGO',              6.9,  5.3,   2.3, 0.4,  '0,0,0'),
    ('LUGAR_PAGO',              9.2,  5.3,   4.6, 0.4,  '0,0,0'),
    ('UNIDAD',                  6.0,  6.6,   0.9, 0.4,  NULL),
    ('SIMBOLO',                 6.9,  6.6,   0.6, 0.4,  NULL),
    ('TOTAL_CONTRIBUCIONES',    5.4, 16.95,  2.1, 0.5,  '0,0,0'),
    ('BOX_PIE',                 0.0, 16.45, 13.8, 3.55, '0,0,0'),
    ('CONTRIBUCIONES_TEXTO',    0.1, 17.45,  8.9, 1.75,  NULL),
    ('OBSERVACIONES',           0.1, 19.2,   8.9, 0.3,  NULL)
  ) AS v (parametro, x, y, ancho, alto, borde)
 WHERE p.formulario IN (SELECT id FROM recibo_mezclado) AND p.parametro = v.parametro;

-- El lugar de pago y la leyenda del pie son largos para el ancho que tienen.
UPDATE sld_formulario_recibo_parametro
   SET font = 'ARIAL|PLAIN|7.0|0,0,0'
 WHERE formulario IN (SELECT id FROM recibo_mezclado) AND parametro = 'LUGAR_PAGO';

UPDATE sld_formulario_recibo_parametro
   SET font = 'ARIAL|PLAIN|6.5|0,0,0'
 WHERE formulario IN (SELECT id FROM recibo_mezclado) AND parametro = 'CONTRIBUCIONES_TEXTO';

UPDATE sld_formulario_recibo_parametro
   SET font = 'ARIAL|BOLD|10.0|0,0,0'
 WHERE formulario IN (SELECT id FROM recibo_mezclado) AND parametro = 'SUELDO_NETO';

-- Una sola leyenda de recibo, con la constancia de entrega del duplicado (la misma del RECIBO_A4).
UPDATE sld_formulario_recibo_parametro
   SET texto = 'CONTRIBUCIONES_TEXTO. Recibí conforme la suma de pesos: SUELDO_LETRA en concepto de mis haberes correspondientes al período indicado y según la presente liquidación, dejando constancia de haber recibido un duplicado de este recibo.'
 WHERE formulario IN (SELECT id FROM recibo_mezclado) AND parametro = 'CONTRIBUCIONES_TEXTO';

-- Resto de las empresas: tienen un solo diseño, pero con textos cortados o encimados. Se corrige
-- solo eso; los colores, títulos y leyendas propios de cada una quedan como están.
CREATE TEMP TABLE recibo_simple ON COMMIT DROP AS
SELECT f.id, f.nombre,
       EXISTS (SELECT 1 FROM sld_formulario_recibo_parametro p WHERE p.formulario = f.id AND p.parametro = 'TITULO_LEGAJO') AS celeste
  FROM sld_formulario_recibo f
 WHERE f.nombre IN ('RECIBO', 'RECIBO_A4')
   AND f.id NOT IN (SELECT id FROM recibo_mezclado);

-- "No Remunerativo" no entra en su columna del RECIBO.
UPDATE sld_formulario_recibo_parametro
   SET font = 'ARIAL|BOLD|6.5|0,0,0'
 WHERE formulario IN (SELECT id FROM recibo_simple WHERE nombre = 'RECIBO')
   AND parametro IN ('NO_REMUNERATIVO_LABEL', 'TITULO_IMPORTE_NO_REMUNERATIVO');

-- RECIBO gris: las observaciones se imprimen sobre la última línea de la leyenda.
UPDATE sld_formulario_recibo_parametro p
   SET y = v.y, ancho = v.ancho, alto = v.alto
  FROM (VALUES
    ('CONTRIBUCIONES_TEXTO', 17.4,  8.9, 1.7),
    ('OBSERVACIONES',        19.15, 8.9, 0.4)
  ) AS v (parametro, y, ancho, alto)
 WHERE p.formulario IN (SELECT id FROM recibo_simple WHERE nombre = 'RECIBO' AND NOT celeste) AND p.parametro = v.parametro;

-- RECIBO celeste: más ancho para el lugar de pago, igual que en el de ICP.
UPDATE sld_formulario_recibo_parametro p
   SET x = v.x, ancho = v.ancho
  FROM (VALUES
    ('TITULO_ULTIMO_DEPOSITO', 0.0, 6.9),
    ('BOX_ULTIMO_DEPOSITO',    0.0, 6.9),
    ('BANCO_DEPOSITO',         4.0, 2.9),
    ('BOX_TAREA',              6.9, 0.0),
    ('TITULO_FECHA_DE_PAGO',   6.9, 2.3),
    ('FECHA_PAGO',             6.9, 2.3),
    ('TITULO_LUGAR_DE_PAGO',   9.2, 4.6),
    ('LUGAR_PAGO',             9.2, 4.6)
  ) AS v (parametro, x, ancho)
 WHERE p.formulario IN (SELECT id FROM recibo_simple WHERE nombre = 'RECIBO' AND celeste) AND p.parametro = v.parametro;

UPDATE sld_formulario_recibo_parametro
   SET font = CASE WHEN formulario IN (SELECT id FROM recibo_simple WHERE nombre = 'RECIBO')
                   THEN 'ARIAL|PLAIN|7.0|0,0,0' ELSE 'ARIAL|PLAIN|7.5|0,0,0' END
 WHERE formulario IN (SELECT id FROM recibo_simple WHERE celeste) AND parametro = 'LUGAR_PAGO';

-- RECIBO_A4 celeste: la leyenda se corta antes de terminar.
UPDATE sld_formulario_recibo_parametro
   SET alto = 2.2
 WHERE formulario IN (SELECT id FROM recibo_simple WHERE nombre = 'RECIBO_A4' AND celeste) AND parametro = 'SUELDO_LETRA';

COMMIT;
