// Angka dan satuannya, juga rentang angka, tidak boleh terpisah baris.
// Teks disimpan dengan spasi biasa (aman saat disalin dan dibaca pembaca layar);
// saat ditampilkan, potongan angka dibungkus elemen yang tidak boleh patah baris.
const UNITS = '%|°C|°|mmHg|meter|m²|mm|cm|km|m|ml|liter|desibel|derajat|gram|kg|jam|menit|detik|hari|minggu|tahun|juta|miliar|triliun|ribu|kali|ruas|tulang|pasang|lobus|ureter|kepala|otot|sel|nefron|kantong|napas|bpm|detak|bagian|tarikan'
const NUM = '\\d[\\d.,]*\\d(?:/\\d+)?|\\d'
const CHUNK = new RegExp(`(?:pH\\s+)?(?:${NUM})(?:\\s*(?:sampai|hingga|–)\\s*(?:${NUM}))?(?:\\s*(?:${UNITS})(?![\\p{L}\\d]))?`, 'gu')

/** Merapikan spasi: spasi tak terputus diganti spasi biasa. */
export function keepUnits(s: string): string {
  return s.replace(/\u00a0/g, ' ')
}

export type Chunk = { t: string; nw: boolean }
/** Memecah teks menjadi potongan; potongan angka (dengan satuan atau rentang) ditandai nw. */
export function unitChunks(s: string): Chunk[] {
  const out: Chunk[] = []
  let last = 0
  for (const m of s.matchAll(CHUNK)) {
    const i = m.index ?? 0
    // hanya bungkus bila potongan memuat spasi (yang bisa patah) atau satuan
    if (!/\s/.test(m[0])) continue
    if (i > last) out.push({ t: s.slice(last, i), nw: false })
    out.push({ t: m[0], nw: true })
    last = i + m[0].length
  }
  if (last < s.length) out.push({ t: s.slice(last), nw: false })
  return out
}

/** Penyambung kata (U+2060): tidak terlihat dan tidak berbunyi, tetapi melarang patah baris di sebelahnya. */
export const WJ = '\u2060'
/** Teks untuk ditampilkan sebagai satu simpul teks: spasi biasa tetap ada, dan di belakang setiap spasi di dalam potongan angka
 *  disisipkan penyambung kata, sehingga "100.000 kali" tidak patah baris. Karena tidak dipecah menjadi beberapa elemen,
 *  pembaca layar membaca satu kalimat utuh dengan spasinya, bukan potongan "sekitar", "100.000 kali", "sehari" yang bisa tergabung. */
export function displayText(s: string): string {
  return unitChunks(s).map((c) => (c.nw ? c.t.replace(/ /g, ' ' + WJ) : c.t)).join('')
}
