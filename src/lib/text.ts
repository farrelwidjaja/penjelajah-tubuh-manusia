// Menjaga angka dan satuannya tetap satu baris: spasi biasa sesudah angka diganti spasi tak terputus.
const UNITS = '%|°C|°|meter|m²|mm|cm|km|m|ml|liter|gram|kg|jam|menit|detik|hari|minggu|tahun|juta|miliar|triliun|ribu|kali|ruas|tulang|pasang|lobus|ureter|kepala|otot|sel|nefron|kantong|napas|bpm'
const UNIT_AFTER = new RegExp(`(\\d)\\s+(?=(?:${UNITS})(?![a-zA-Z]))`, 'g')
export function keepUnits(s: string): string {
  return s.replace(UNIT_AFTER, '$1\u00a0').replace(/\bpH\s+(?=\d)/g, 'pH\u00a0')
}
