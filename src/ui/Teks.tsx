import { displayText } from '../lib/text.ts'

/** Menampilkan teks sebagai satu simpul teks dengan spasi biasa di mana pun, termasuk di sekitar angka. Angka dan satuannya
 *  (misalnya "600 otot", "43 sampai 45 cm") dijaga tidak patah baris dengan penyambung kata yang tidak terlihat di belakang spasinya,
 *  bukan dengan elemen terpisah, sehingga teks aksesibilitas tetap satu kalimat utuh: "sekitar 100.000 kali sehari". */
export function Teks({ s }: { s: string }) {
  return <>{displayText(s)}</>
}
