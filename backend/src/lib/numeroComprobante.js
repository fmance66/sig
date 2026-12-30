// Número de comprobante de I.V.A.: "L PPPPP NNNNNNNN" (letra, punto de venta con 5
// dígitos y número con 8), igual que los migrados del sistema anterior. Forma parte de
// la PK, así que tiene que guardarse siempre con el mismo formato.
// Devuelve null si alguna de las partes no es válida.
function armarNumeroComprobante(letra, punto, numero) {
  const l = String(letra ?? '').trim().toUpperCase();
  const p = String(punto ?? '').trim();
  const n = String(numero ?? '').trim();
  if (!/^[A-Z]$/.test(l) || !/^\d{1,5}$/.test(p) || !/^\d{1,8}$/.test(n)) return null;
  return `${l} ${p.padStart(5, '0')} ${n.padStart(8, '0')}`;
}

const esNumeroCompleto = numero => /^[A-Z] \d{5} \d{8}$/.test(String(numero ?? ''));

module.exports = { armarNumeroComprobante, esNumeroCompleto };
