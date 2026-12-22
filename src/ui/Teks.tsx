import { unitChunks } from '../lib/text.ts'

/** Menampilkan teks sebagai satu simpul teks. Spasi di dalam angka beserta satuannya diganti spasi tak terputus,
 *  supaya tidak terpisah baris tetapi tetap dibaca sebagai spasi oleh pembaca layar (bukan "sekitar25/10"). */
export function nbspUnits(s: string): string {
  return unitChunks(s).map((c) => (c.nw ? c.t.replace(/ /g, '\u00a0') : c.t)).join('')
}

export function Teks({ s }: { s: string }) {
  return <>{nbspUnits(s)}</>
}
