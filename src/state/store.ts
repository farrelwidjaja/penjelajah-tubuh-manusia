import { create } from 'zustand'
import type { LayerId, SystemId, Sex } from '../data/types.ts'
import { load, save, welcomeSeen } from '../lib/persist.ts'

export type Sheet = null | 'organ' | 'system' | 'list' | 'learn' | 'quiz' | 'settings' | 'layers' | 'menu'
export type Quality = 'otomatis' | 'rendah' | 'sedang' | 'tinggi'
export type Pace = 'istirahat' | 'jalan' | 'lari'
export type Breath = 'normal' | 'dalam' | 'tahan'

export const BPM: Record<Pace, number> = { istirahat: 70, jalan: 100, lari: 150 }

type Settings = { sound: boolean; quality: Quality; reduceMotion: boolean | null; autoRotate: boolean; labels: boolean }
const defaults: Settings = { sound: false, quality: 'otomatis', reduceMotion: null, autoRotate: true, labels: true }
const stored = load<Partial<Settings>>('pengaturan', {})

export type CamCmd = { kind: 'fly'; organ: string; instant?: boolean } | { kind: 'view'; pusat: [number, number, number]; arah: [number, number, number]; ukuran: number } | { kind: 'reset' } | { kind: 'zoom'; dir: 1 | -1 } | { kind: 'flip' }

const allLayers: Record<LayerId, boolean> = { kulit: true, otot: true, tulang: true, organ: true, pembuluh: true, saraf: true }

type State = Settings & {
  /** Model yang tampil: laki-laki atau perempuan. */
  sex: Sex
  layers: Record<LayerId, boolean>
  xray: boolean
  selected: string | null
  hovered: string | null
  system: SystemId | null
  sheet: Sheet
  welcome: boolean
  tour: { active: boolean; step: number }
  tourDone: boolean
  pace: Pace
  bpm: number
  breath: Breath
  breathT0: number
  digest: { playing: boolean; t: number }
  nerve: { t0: number | null }
  /** Simulasi otot bergerak yang mempercepat aliran limfa. */
  lymphPump: boolean
  /** Jalur indra yang sedang dianimasikan. */
  sense: { id: 'lihat' | 'dengar' | 'cium' | 'kecap' | 'raba' | null; t0: number }
  camCmd: { id: number; cmd: CamCmd } | null
  /** Ruang yang tertutup panel, dipakai kamera supaya organ tidak tertutup. */
  /** bar: tinggi bagian bawah yang tertutup panel atau bilah sistem saja, dipakai untuk menempatkan tombol di atasnya */
  cover: { right: number; bottom: number; left: number; top: number; bar: number }
  autoLevel: 'rendah' | 'sedang' | 'tinggi'
  prefersReduced: boolean
  ready: boolean
  /** Kemajuan membangun model: tahap ke-n dari total. */
  loadStage: { n: number; total: number; teks: string }
  softMode: boolean
  /** Sisi tubuh yang sedang menghadap kamera, untuk penanda Tampak depan atau belakang. */
  tampak: 'depan' | 'belakang' | 'kiri' | 'kanan'
  quizBest: number | null
  setLayer: (id: LayerId, on: boolean) => void
  setLayers: (l: Partial<Record<LayerId, boolean>>, exclusive?: boolean) => void
  peel: (depth: number) => void
  setXray: (on: boolean) => void
  select: (id: string | null, opts?: { fly?: boolean; keepSheet?: boolean }) => void
  setSystem: (id: SystemId | null) => void
  setSheet: (s: Sheet) => void
  cam: (c: CamCmd) => void
  setSettings: (s: Partial<Settings>) => void
  set: (p: Partial<State>) => void
}

export const PEEL_ORDER: LayerId[] = ['kulit', 'otot', 'tulang', 'organ', 'pembuluh', 'saraf']

let camId = 0

export const useStore = create<State>((set, get) => ({
  ...defaults,
  ...stored,
  sex: load<Sex>('model', 'l') === 'p' ? 'p' : 'l',
  layers: { ...allLayers },
  xray: false,
  selected: null,
  hovered: null,
  system: null,
  sheet: null,
  welcome: !welcomeSeen(),
  tour: { active: false, step: 0 },
  tourDone: false,
  pace: 'istirahat',
  bpm: BPM.istirahat,
  breath: 'normal',
  breathT0: 0,
  digest: { playing: false, t: 0 },
  nerve: { t0: null },
  lymphPump: false,
  sense: { id: null, t0: 0 },
  camCmd: null,
  cover: { right: 0, bottom: 0, left: 0, top: 0, bar: 0 },
  autoLevel: 'tinggi',
  prefersReduced: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  ready: false,
  loadStage: { n: 0, total: 5, teks: 'Memuat mesin 3D' },
  softMode: false,
  tampak: 'depan',
  quizBest: load<number | null>('kuis-terbaik', null),
  setLayer: (id, on) => set((s) => ({ layers: { ...s.layers, [id]: on } })),
  setLayers: (l, exclusive) => set((s) => ({ layers: exclusive ? { kulit: false, otot: false, tulang: false, organ: false, pembuluh: false, saraf: false, ...l } : { ...s.layers, ...l } })),
  peel: (depth) => {
    const layers = { ...allLayers }
    PEEL_ORDER.forEach((id, i) => { layers[id] = i >= depth })
    set({ layers })
  },
  setXray: (on) => set({ xray: on }),
  select: (id, opts) => {
    const s = get()
    set({ selected: id, sheet: id ? 'organ' : opts?.keepSheet ? s.sheet : s.sheet === 'organ' ? null : s.sheet })
    if (id && opts?.fly !== false) get().cam({ kind: 'fly', organ: id })
  },
  setSystem: (id) => set({ system: id, sheet: id ? 'system' : null, selected: null }),
  setSheet: (sheet) => set((s) => ({ sheet, selected: sheet === 'organ' ? s.selected : null })),
  cam: (cmd) => set({ camCmd: { id: ++camId, cmd } }),
  setSettings: (p) => {
    set(p)
    const s = get()
    save('pengaturan', { sound: s.sound, quality: s.quality, reduceMotion: s.reduceMotion, autoRotate: s.autoRotate, labels: s.labels })
  },
  set: (p) => set(p),
}))

export const reducedMotion = (s: Pick<State, 'reduceMotion' | 'prefersReduced'>) => s.reduceMotion ?? s.prefersReduced

if (typeof matchMedia !== 'undefined') {
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => useStore.setState({ prefersReduced: e.matches }))
}
