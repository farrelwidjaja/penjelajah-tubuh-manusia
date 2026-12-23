import type { ReactNode } from 'react'

/** Teks yang tampil dalam beberapa potongan (tebal, kecil, tidak patah baris) dibacakan sebagai SATU kalimat utuh dengan spasi biasa.
 *  Pembaca layar dan alat aksesibilitas hanya melihat salinan teks utuh (sr-only); potongan tampilan disembunyikan dari mereka.
 *  Tanpa ini, alat yang memangkas tiap potongan menggabungkan kata, misalnya "70detak" atau "Tampakdepan". */
export function Satu({ teks, children }: { teks: string; children: ReactNode }) {
  return <><span className="sr-only sr-teks">{teks.replace(/[\u00a0\u2060\u202f]/g, ' ')}</span><span aria-hidden="true">{children}</span></>
}
