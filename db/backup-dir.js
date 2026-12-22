// Resuelve el backup MySQL más reciente (db/mysql/data/AAAA-MM-DD/) y el dump de
// cada base por su prefijo, para que los scripts de migración no queden atados
// a una fecha/hora de dump fija.
const fs = require('fs');
const path = require('path');

const DATA_ROOT = path.join(__dirname, 'mysql', 'data');

const dateDirs = fs.readdirSync(DATA_ROOT, { withFileTypes: true })
  .filter(d => d.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(d.name))
  .map(d => d.name)
  .sort();

const BACKUP_DIR = process.env.BACKUP_DIR
  || (dateDirs.length ? path.join(DATA_ROOT, dateDirs[dateDirs.length - 1]) : DATA_ROOT);

// dumpFile('icp sa') → 'icp sa_2026-12-22_18-34.sql'
function dumpFile(prefix) {
  const re = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_\\d{4}-\\d{2}-\\d{2}_\\d{2}-\\d{2}\\.sql$`);
  const matches = fs.readdirSync(BACKUP_DIR).filter(f => re.test(f)).sort();
  if (!matches.length) throw new Error(`No hay dump '${prefix}_*.sql' en ${BACKUP_DIR}`);
  return matches[matches.length - 1];
}

module.exports = { BACKUP_DIR, dumpFile };
