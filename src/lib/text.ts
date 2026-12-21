// Menjaga angka dan satuannya tetap satu baris: spasi biasa sesudah angka diganti spasi tak terputus.
const UNIT_AFTER = /(\d)\s+(?=(?:%|°|m²|mm|cm|km|m\b|ml|liter|gram|kg|g\b|jam|menit|detik|hari|minggu|tahun|juta|miliar|triliun|ribu|kali|ruas|tulang|pasang|lobus|ureter|kepala|otot|sel|nefron|kantong|bpm|napas)\b?)/g
export function keepUnits(s: string): string {
  return s.replace(UNIT_AFTER, '$1\u00a0').replace(/\bpH\s+(?=\d)/g, 'pH\u00a0')
}
