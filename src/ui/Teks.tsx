import { Fragment } from 'react'
import { unitChunks } from '../lib/text.ts'

/** Menampilkan teks dengan spasi biasa; angka beserta satuannya tidak terpisah baris. */
export function Teks({ s }: { s: string }) {
  return <>{unitChunks(s).map((c, i) => (c.nw ? <span key={i} className="nw">{c.t}</span> : <Fragment key={i}>{c.t}</Fragment>))}</>
}
