-- Categoría de costo laboral (recibo Ley 27.802) de cada descuento/contribución en
-- sld_concepto_lsd: un único flag por concepto. El legacy los traía vacíos o con todo
-- en true (Jubilación/O.S./Sepelio de la empresa 5 sumaban en 3 categorías a la vez).
-- Mismo mapeo que CATEGORIAS_COSTO_LABORAL en db/migrate-from-mysql.js.

BEGIN;

-- empresa 1 (icp_sa)
INSERT INTO sld_concepto_lsd (concepto, empresa)
  SELECT id, empresa FROM sld_concepto
  WHERE empresa = 1 AND columna IN ('DESCUENTO','CONTRIBUCION')
  ON CONFLICT DO NOTHING;
UPDATE sld_concepto_lsd SET aporte_sipa = false, aporte_inssjyp = false, aporte_obrasocial = false, aporte_libre1 = false, aporte_libre2 = false, contribucion_sipa = false, contribucion_inssjyp = false, contribucion_obrasocial = false, contribucion_fne = false, contribucion_aaff = false, contribucion_lrt = false, contribucion_libre1 = false, contribucion_libre2 = false
  WHERE empresa = 1 AND concepto IN (SELECT id FROM sld_concepto
    WHERE empresa = 1 AND columna IN ('DESCUENTO','CONTRIBUCION'));
UPDATE sld_concepto_lsd SET aporte_sipa = true WHERE empresa = 1 AND concepto IN ('500', '600');
UPDATE sld_concepto_lsd SET aporte_inssjyp = true WHERE empresa = 1 AND concepto IN ('510', '610');
UPDATE sld_concepto_lsd SET aporte_obrasocial = true WHERE empresa = 1 AND concepto IN ('520', '525', '620');
UPDATE sld_concepto_lsd SET aporte_libre1 = true WHERE empresa = 1 AND concepto IN ('530');
UPDATE sld_concepto_lsd SET contribucion_sipa = true WHERE empresa = 1 AND concepto IN ('720');
UPDATE sld_concepto_lsd SET contribucion_inssjyp = true WHERE empresa = 1 AND concepto IN ('730');
UPDATE sld_concepto_lsd SET contribucion_aaff = true WHERE empresa = 1 AND concepto IN ('740');
UPDATE sld_concepto_lsd SET contribucion_fne = true WHERE empresa = 1 AND concepto IN ('750');
UPDATE sld_concepto_lsd SET contribucion_lrt = true WHERE empresa = 1 AND concepto IN ('760');
UPDATE sld_concepto_lsd SET contribucion_libre2 = true WHERE empresa = 1 AND concepto IN ('770');
UPDATE sld_concepto_lsd SET contribucion_obrasocial = true WHERE empresa = 1 AND concepto IN ('790');
UPDATE sld_concepto_lsd SET contribucion_libre1 = true WHERE empresa = 1 AND concepto IN ('800');

-- empresa 2 (master)
INSERT INTO sld_concepto_lsd (concepto, empresa)
  SELECT id, empresa FROM sld_concepto
  WHERE empresa = 2 AND columna IN ('DESCUENTO','CONTRIBUCION')
  ON CONFLICT DO NOTHING;
UPDATE sld_concepto_lsd SET aporte_sipa = false, aporte_inssjyp = false, aporte_obrasocial = false, aporte_libre1 = false, aporte_libre2 = false, contribucion_sipa = false, contribucion_inssjyp = false, contribucion_obrasocial = false, contribucion_fne = false, contribucion_aaff = false, contribucion_lrt = false, contribucion_libre1 = false, contribucion_libre2 = false
  WHERE empresa = 2 AND concepto IN (SELECT id FROM sld_concepto
    WHERE empresa = 2 AND columna IN ('DESCUENTO','CONTRIBUCION'));
UPDATE sld_concepto_lsd SET aporte_sipa = true WHERE empresa = 2 AND concepto IN ('500', '600');
UPDATE sld_concepto_lsd SET aporte_inssjyp = true WHERE empresa = 2 AND concepto IN ('510', '610');
UPDATE sld_concepto_lsd SET aporte_obrasocial = true WHERE empresa = 2 AND concepto IN ('520', '525', '620');
UPDATE sld_concepto_lsd SET aporte_libre1 = true WHERE empresa = 2 AND concepto IN ('530');
UPDATE sld_concepto_lsd SET contribucion_sipa = true WHERE empresa = 2 AND concepto IN ('720');
UPDATE sld_concepto_lsd SET contribucion_inssjyp = true WHERE empresa = 2 AND concepto IN ('730');
UPDATE sld_concepto_lsd SET contribucion_aaff = true WHERE empresa = 2 AND concepto IN ('740');
UPDATE sld_concepto_lsd SET contribucion_fne = true WHERE empresa = 2 AND concepto IN ('750');
UPDATE sld_concepto_lsd SET contribucion_lrt = true WHERE empresa = 2 AND concepto IN ('760');
UPDATE sld_concepto_lsd SET contribucion_libre2 = true WHERE empresa = 2 AND concepto IN ('770');

-- empresa 3 (minucc_luis)
INSERT INTO sld_concepto_lsd (concepto, empresa)
  SELECT id, empresa FROM sld_concepto
  WHERE empresa = 3 AND columna IN ('DESCUENTO','CONTRIBUCION')
  ON CONFLICT DO NOTHING;
UPDATE sld_concepto_lsd SET aporte_sipa = false, aporte_inssjyp = false, aporte_obrasocial = false, aporte_libre1 = false, aporte_libre2 = false, contribucion_sipa = false, contribucion_inssjyp = false, contribucion_obrasocial = false, contribucion_fne = false, contribucion_aaff = false, contribucion_lrt = false, contribucion_libre1 = false, contribucion_libre2 = false
  WHERE empresa = 3 AND concepto IN (SELECT id FROM sld_concepto
    WHERE empresa = 3 AND columna IN ('DESCUENTO','CONTRIBUCION'));
UPDATE sld_concepto_lsd SET aporte_sipa = true WHERE empresa = 3 AND concepto IN ('400');
UPDATE sld_concepto_lsd SET aporte_inssjyp = true WHERE empresa = 3 AND concepto IN ('410');
UPDATE sld_concepto_lsd SET aporte_obrasocial = true WHERE empresa = 3 AND concepto IN ('420', '450', '460');
UPDATE sld_concepto_lsd SET aporte_libre1 = true WHERE empresa = 3 AND concepto IN ('440');

-- empresa 4 (minucci_pablo)
INSERT INTO sld_concepto_lsd (concepto, empresa)
  SELECT id, empresa FROM sld_concepto
  WHERE empresa = 4 AND columna IN ('DESCUENTO','CONTRIBUCION')
  ON CONFLICT DO NOTHING;
UPDATE sld_concepto_lsd SET aporte_sipa = false, aporte_inssjyp = false, aporte_obrasocial = false, aporte_libre1 = false, aporte_libre2 = false, contribucion_sipa = false, contribucion_inssjyp = false, contribucion_obrasocial = false, contribucion_fne = false, contribucion_aaff = false, contribucion_lrt = false, contribucion_libre1 = false, contribucion_libre2 = false
  WHERE empresa = 4 AND concepto IN (SELECT id FROM sld_concepto
    WHERE empresa = 4 AND columna IN ('DESCUENTO','CONTRIBUCION'));
UPDATE sld_concepto_lsd SET aporte_sipa = true WHERE empresa = 4 AND concepto IN ('400');
UPDATE sld_concepto_lsd SET aporte_inssjyp = true WHERE empresa = 4 AND concepto IN ('410');
UPDATE sld_concepto_lsd SET aporte_obrasocial = true WHERE empresa = 4 AND concepto IN ('420', '421', '425', '450', '460');
UPDATE sld_concepto_lsd SET aporte_libre1 = true WHERE empresa = 4 AND concepto IN ('440');
UPDATE sld_concepto_lsd SET contribucion_sipa = true WHERE empresa = 4 AND concepto IN ('1300', '1301');
UPDATE sld_concepto_lsd SET contribucion_inssjyp = true WHERE empresa = 4 AND concepto IN ('1302');
UPDATE sld_concepto_lsd SET contribucion_fne = true WHERE empresa = 4 AND concepto IN ('1303');
UPDATE sld_concepto_lsd SET contribucion_aaff = true WHERE empresa = 4 AND concepto IN ('1304');
UPDATE sld_concepto_lsd SET contribucion_obrasocial = true WHERE empresa = 4 AND concepto IN ('1305');
UPDATE sld_concepto_lsd SET contribucion_libre2 = true WHERE empresa = 4 AND concepto IN ('1306');
UPDATE sld_concepto_lsd SET contribucion_lrt = true WHERE empresa = 4 AND concepto IN ('1307');
UPDATE sld_concepto_lsd SET contribucion_libre1 = true WHERE empresa = 4 AND concepto IN ('1308', '1309');

-- empresa 5 (thompson_y_french_sa)
INSERT INTO sld_concepto_lsd (concepto, empresa)
  SELECT id, empresa FROM sld_concepto
  WHERE empresa = 5 AND columna IN ('DESCUENTO','CONTRIBUCION')
  ON CONFLICT DO NOTHING;
UPDATE sld_concepto_lsd SET aporte_sipa = false, aporte_inssjyp = false, aporte_obrasocial = false, aporte_libre1 = false, aporte_libre2 = false, contribucion_sipa = false, contribucion_inssjyp = false, contribucion_obrasocial = false, contribucion_fne = false, contribucion_aaff = false, contribucion_lrt = false, contribucion_libre1 = false, contribucion_libre2 = false
  WHERE empresa = 5 AND concepto IN (SELECT id FROM sld_concepto
    WHERE empresa = 5 AND columna IN ('DESCUENTO','CONTRIBUCION'));
UPDATE sld_concepto_lsd SET aporte_sipa = true WHERE empresa = 5 AND concepto IN ('400');
UPDATE sld_concepto_lsd SET aporte_inssjyp = true WHERE empresa = 5 AND concepto IN ('410');
UPDATE sld_concepto_lsd SET aporte_obrasocial = true WHERE empresa = 5 AND concepto IN ('420', '450', '452', '454', '455', '456', '457', '458');
UPDATE sld_concepto_lsd SET aporte_libre1 = true WHERE empresa = 5 AND concepto IN ('440', '442');
UPDATE sld_concepto_lsd SET contribucion_sipa = true WHERE empresa = 5 AND concepto IN ('1300');
UPDATE sld_concepto_lsd SET contribucion_inssjyp = true WHERE empresa = 5 AND concepto IN ('1301');
UPDATE sld_concepto_lsd SET contribucion_fne = true WHERE empresa = 5 AND concepto IN ('1302');
UPDATE sld_concepto_lsd SET contribucion_aaff = true WHERE empresa = 5 AND concepto IN ('1303');
UPDATE sld_concepto_lsd SET contribucion_obrasocial = true WHERE empresa = 5 AND concepto IN ('1304');
UPDATE sld_concepto_lsd SET contribucion_libre2 = true WHERE empresa = 5 AND concepto IN ('1305');
UPDATE sld_concepto_lsd SET contribucion_lrt = true WHERE empresa = 5 AND concepto IN ('1306');
UPDATE sld_concepto_lsd SET contribucion_libre1 = true WHERE empresa = 5 AND concepto IN ('1307', '1308');

-- empresa 6 (zurawski_jorge_hecto)
INSERT INTO sld_concepto_lsd (concepto, empresa)
  SELECT id, empresa FROM sld_concepto
  WHERE empresa = 6 AND columna IN ('DESCUENTO','CONTRIBUCION')
  ON CONFLICT DO NOTHING;
UPDATE sld_concepto_lsd SET aporte_sipa = false, aporte_inssjyp = false, aporte_obrasocial = false, aporte_libre1 = false, aporte_libre2 = false, contribucion_sipa = false, contribucion_inssjyp = false, contribucion_obrasocial = false, contribucion_fne = false, contribucion_aaff = false, contribucion_lrt = false, contribucion_libre1 = false, contribucion_libre2 = false
  WHERE empresa = 6 AND concepto IN (SELECT id FROM sld_concepto
    WHERE empresa = 6 AND columna IN ('DESCUENTO','CONTRIBUCION'));
UPDATE sld_concepto_lsd SET aporte_sipa = true WHERE empresa = 6 AND concepto IN ('400');
UPDATE sld_concepto_lsd SET aporte_inssjyp = true WHERE empresa = 6 AND concepto IN ('410');
UPDATE sld_concepto_lsd SET aporte_obrasocial = true WHERE empresa = 6 AND concepto IN ('420', '450');
UPDATE sld_concepto_lsd SET aporte_libre1 = true WHERE empresa = 6 AND concepto IN ('440');
UPDATE sld_concepto_lsd SET contribucion_sipa = true WHERE empresa = 6 AND concepto IN ('1300');
UPDATE sld_concepto_lsd SET contribucion_inssjyp = true WHERE empresa = 6 AND concepto IN ('1301');
UPDATE sld_concepto_lsd SET contribucion_fne = true WHERE empresa = 6 AND concepto IN ('1302');
UPDATE sld_concepto_lsd SET contribucion_aaff = true WHERE empresa = 6 AND concepto IN ('1303');
UPDATE sld_concepto_lsd SET contribucion_obrasocial = true WHERE empresa = 6 AND concepto IN ('1305');
UPDATE sld_concepto_lsd SET contribucion_libre2 = true WHERE empresa = 6 AND concepto IN ('1306');
UPDATE sld_concepto_lsd SET contribucion_lrt = true WHERE empresa = 6 AND concepto IN ('1307');
UPDATE sld_concepto_lsd SET contribucion_libre1 = true WHERE empresa = 6 AND concepto IN ('1308', '1309');

COMMIT;
