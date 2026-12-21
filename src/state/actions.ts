import { useStore } from './store.ts'
import { SYSTEM_MAP, TOUR } from '../data/learn.ts'
import type { SystemId } from '../data/types.ts'
import { setWelcomeSeen } from '../lib/persist.ts'
import { ORGAN_MAP } from '../data/organs.ts'

type View = { pusat: [number, number, number]; arah: [number, number, number]; ukuran: number } | null
const SYSTEM_VIEW: Record<SystemId, View> = {
  rangka: null, otot: null, saraf: null, peredaran: null,
  pernapasan: { pusat: [0, 1.32, 0.0], arah: [0.25, 0.15, 1], ukuran: 0.17 },
  pencernaan: { pusat: [0, 1.15, 0.02], arah: [0.2, 0.1, 1], ukuran: 0.3 },
  kemih: { pusat: [0, 0.99, -0.02], arah: [0.3, 0.12, 1], ukuran: 0.17 },
  endokrin: { pusat: [0, 1.3, 0.02], arah: [0.25, 0.1, 1], ukuran: 0.22 },
}

export function openSystem(id: SystemId) {
  const s = useStore.getState()
  const info = SYSTEM_MAP[id]
  if (s.tour.active) endTour(false)
  // Sistem menampilkan persis lapisan miliknya, tanpa kulit dan tanpa mode tembus pandang,
  // sehingga penggeser, kotak centang, dan model selalu sama.
  s.setLayers(Object.fromEntries(info.lapisan.map((l) => [l, true])), true)
  s.setXray(false)
  s.setSystem(id)
  useStore.setState({ digest: { playing: false, t: 0 }, nerve: { t0: null }, breath: 'normal', tourDone: false })
  const view = SYSTEM_VIEW[id]
  if (view) s.cam({ kind: 'view', ...view })
  else s.cam({ kind: 'reset' })
}

export function closeSystem() {
  const s = useStore.getState()
  s.setSystem(null)
  s.setLayers({ kulit: true, otot: true, tulang: true, organ: true, pembuluh: true, saraf: true })
  s.setXray(false)
  useStore.setState({ digest: { playing: false, t: 0 }, nerve: { t0: null }, breath: 'normal' })
  s.cam({ kind: 'reset' })
}

/** Tombol "Kembalikan tampilan": organ dilepas, panel organ ditutup, kamera kembali ke tampilan awal utuh. */
export function resetView() {
  const s = useStore.getState()
  if (s.selected && !s.tour.active) s.select(null)
  s.cam({ kind: 'reset' })
}

export function startTour() {
  const s = useStore.getState()
  if (s.system) closeSystem()
  useStore.setState({ tour: { active: true, step: 0 }, sheet: null, selected: null, welcome: false })
  setWelcomeSeen(true)
  goTour(0)
}

export function goTour(step: number) {
  const stop = TOUR[step]
  const s = useStore.getState()
  const layers = Object.fromEntries(stop.lapisan.map((l) => [l, true]))
  s.setLayers(layers, true)
  s.setXray(!!stop.xray)
  useStore.setState({ tour: { active: true, step }, selected: stop.organ, sheet: null })
  if (stop.view) s.cam({ kind: 'view', ...stop.view })
  else s.cam({ kind: 'fly', organ: stop.organ })
}

export function endTour(resetView = true) {
  const s = useStore.getState()
  useStore.setState({ tour: { active: false, step: 0 }, selected: null })
  s.setLayers({ kulit: true, otot: true, tulang: true, organ: true, pembuluh: true, saraf: true })
  s.setXray(false)
  if (resetView) s.cam({ kind: 'reset' })
}

/** Memilih organ dari daftar atau pencarian: semua lapisan yang menutupinya dimatikan,
 *  sehingga organ benar-benar tampak dan keadaan lapisan tetap jujur. */
export function focusOrgan(id: string) {
  const s0 = useStore.getState()
  if (s0.tour.active) endTour(false)
  if (s0.system && !SYSTEM_MAP[s0.system].organ.includes(id)) closeSystem()
  const s = useStore.getState()
  const o = ORGAN_MAP[id]
  if (o.layer === 'organ') s.setLayers({ kulit: false, otot: false, tulang: false, organ: true })
  else if (o.layer === 'tulang') s.setLayers({ kulit: false, otot: false, tulang: true })
  else if (o.layer === 'otot') s.setLayers({ kulit: false, otot: true })
  else s.setLayer(o.layer, true)
  if (!s.system) s.setXray(false)
  useStore.getState().select(id)
}
