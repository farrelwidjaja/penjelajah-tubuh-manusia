// Daftar label dan lapisan label (DOM). Tidak memakai pustaka 3D supaya bisa tampil sebelum model selesai dimuat.
import { ORGANS } from '../data/organs.ts'
import type { LayerId, SystemId } from '../data/types.ts'
import { useStore } from '../state/store.ts'
import { openSystem } from '../state/actions.ts'
import { LABEL_AT, LABEL_ALT, EXTRA_AT, DEEP } from '../three/labelAnchors.ts'
type V3 = [number, number, number]

export type LabelDef = {
  id: string
  nama: string
  at: V3
  /** Titik cadangan di sisi lain organ, dipakai bila titik utama membelakangi kamera atau terhalang. */
  alts?: V3[]
  layer: LayerId
  /** Organ yang dipilih saat label diklik. */
  organ?: string
  /** Material yang menjadi bagian label ini (bila bukan organ). */
  keys?: string[]
  /** Sistem yang dibuka saat label diklik. */
  sys?: SystemId
  /** Hanya tampil saat sistem ini terbuka. */
  only?: SystemId
  /** Arah hadap titik label; null berarti di tengah tubuh dan selalu boleh tampil. */
  normal: [number, number] | null
  wajib: boolean
}

export const normalOf = (at: V3, center: boolean): [number, number] | null => {
  if (center) return null
  // organ yang terletak dalam tidak memakai arah hadap; yang menentukan adalah apakah titiknya terhalang bagian lain
  const len = Math.hypot(at[0], at[2])
  return len > 0.035 ? [at[0] / len, at[2] / len] : null
}
const CENTER = new Set(['otak', 'tulang-belakang', 'tengkorak', ...DEEP])

export const LABELS: LabelDef[] = [
  ...ORGANS.map((o) => {
    const at = LABEL_AT[o.id] ?? o.pusat
    return { id: o.id, nama: o.nama, at, alts: LABEL_ALT[o.id], layer: o.layer, organ: o.id, normal: normalOf(at, CENTER.has(o.id)), wajib: o.wajib }
  }),
  { id: 'x-vena', nama: 'Vena', at: EXTRA_AT['x-vena'], layer: 'pembuluh' as LayerId, keys: ['vena'], sys: 'peredaran' as SystemId, normal: normalOf(EXTRA_AT['x-vena'], false), wajib: false },
]

export const labelEls: Record<string, HTMLDivElement | null> = {}
function clickLabel(l: LabelDef) {
  const s = useStore.getState()
  if (l.organ) s.select(l.organ)
  else if (l.sys && s.system !== l.sys) openSystem(l.sys)
}

/** Lapisan label (DOM), diletakkan di luar kanvas. */
export function LabelLayer() {
  const selected = useStore((s) => s.selected)
  const on = useStore((s) => s.labels)
  return (
    <div className={'labels' + (on ? '' : ' is-off')} aria-hidden="true">
      {LABELS.map((l) => (
        <div key={l.id} ref={(el) => { labelEls[l.id] = el }} className={'label' + (selected && selected === l.organ ? ' is-focus' : '') + (l.organ ? '' : ' is-extra')} onClick={() => clickLabel(l)}>
          <span className="label-line" />
          <span className="label-dot" />
          <span className="label-text">{l.nama}</span>
        </div>
      ))}
    </div>
  )
}

