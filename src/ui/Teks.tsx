import { unitChunks } from '../lib/text.ts'

/** Menampilkan teks dengan spasi biasa di mana pun, termasuk di sekitar angka. Potongan angka beserta satuannya
 *  (misalnya "600 otot", "1 sampai 2", "43 sampai 45 cm") dibungkus elemen yang tidak boleh patah baris lewat CSS,
 *  bukan dengan spasi tak terputus, sehingga teks aksesibilitas dan teks yang disalin tetap "600 otot", bukan "600otot". */
export function Teks({ s }: { s: string }) {
  return <>{unitChunks(s).map((c, i) => (c.nw ? <span key={i} className="nw">{c.t}</span> : c.t))}</>
}
