import { unitChunks } from '../lib/text.ts'
import { Satu } from './Satu.tsx'

/** Menampilkan teks dengan spasi biasa. Bila ada potongan angka beserta satuannya (misalnya "600 otot", "24 sampai 72 jam"),
 *  potongan itu dibungkus elemen yang tidak patah baris untuk tampilan, sedangkan pembaca layar membaca satu salinan kalimat
 *  utuh berspasi biasa, tanpa spasi tak terputus atau penyambung kata. */
export function Teks({ s }: { s: string }) {
  const chunks = unitChunks(s)
  if (!chunks.some((c) => c.nw)) return <>{s}</>
  return <Satu teks={s}>{chunks.map((c, i) => (c.nw ? <span key={i} className="nw">{c.t}</span> : c.t))}</Satu>
}
