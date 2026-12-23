import { useStore } from './store.ts'
import { SYSTEM_MAP, TOUR } from '../data/learn.ts'
import type { SystemId, Sex } from '../data/types.ts'
import { save } from '../lib/persist.ts'
import { setWelcomeSeen } from '../lib/persist.ts'
import { ORGAN_MAP } from '../data/organs.ts'

type View = { pusat: [number, number, number]; arah: [number, number, number]; ukuran: number } | null
const SYSTEM_VIEW: Record<SystemId, View> = {
  // rangka dilihat lurus dari depan, supaya panggul tampak simetris (sudut miring tampilan awal membuat tulang usus kiri tampak lebih besar)
  rangka: { pusat: [0, 0.88, 0.0], arah: [0, 0.06, 1], ukuran: 0.41 },
  otot: null, saraf: null, peredaran: null,
  // dilihat hampir mendatar, supaya diafragma terbaca sebagai kubah melengkung seperti dari dekat, bukan cakram datar dari atas
  pernapasan: { pusat: [0, 1.3, 0.0], arah: [0.25, 0.04, 1], ukuran: 0.17 },
  pencernaan: { pusat: [0, 1.15, 0.02], arah: [0.2, 0.1, 1], ukuran: 0.3 },
  kemih: { pusat: [0, 0.99, -0.02], arah: [0.3, 0.12, 1], ukuran: 0.17 },
  endokrin: { pusat: [0, 1.3, 0.02], arah: [0.25, 0.1, 1], ukuran: 0.22 },
  reproduksi: { pusat: [0, 0.95, 0.03], arah: [0.25, 0.1, 1], ukuran: 0.2 },
  limfatik: { pusat: [0, 1.22, 0.02], arah: [0.2, 0.1, 1], ukuran: 0.34 },
  // Indra dilihat benar-benar dari depan, supaya kedua telinga tampak simetris (dulu kamera miring 22 derajat ke kanan)
  indra: { pusat: [0, 1.6, 0.03], arah: [0, 0.1, 1], ukuran: 0.11 },
}
/** Organ reproduksi laki-laki berkumpul di panggul; pada perempuan kelenjar susu di dada ikut terlihat. */
const REPRO_VIEW: Record<Sex, View> = {
  l: { pusat: [0, 0.86, 0.04], arah: [0.3, 0.1, 1], ukuran: 0.1 },
  p: { pusat: [0, 1.095, 0.03], arah: [0.25, 0.1, 1], ukuran: 0.25 },
}
const viewOf = (id: SystemId, sex: Sex = useStore.getState().sex) => (id === 'reproduksi' ? REPRO_VIEW[sex] : SYSTEM_VIEW[id])

/** Organ ini ada di model yang sedang tampil? */
export const inModel = (id: string, sex: Sex = useStore.getState().sex) => {
  const o = ORGAN_MAP[id]
  return !o || !o.sex || o.sex === sex
}

/**
 * Ganti model laki-laki atau perempuan. Lapisan dan sistem tetap; panel organ yang tidak ada di model baru ditutup;
 * kamera kembali menghadap depan (atau ke organ yang tetap terbuka).
 */
export function setSex(sex: Sex) {
  const s = useStore.getState()
  if (s.sex === sex) return
  save('model', sex)
  const keep = s.selected && inModel(s.selected, sex) ? s.selected : null
  useStore.setState({ sex, hovered: null })
  if (s.selected && !keep) s.select(null)
  if (s.tour.active) { tourSex = sex; goTour(s.tour.step); return }
  if (keep) s.cam({ kind: 'fly', organ: keep })
  else if (s.system && viewOf(s.system, sex)) s.cam({ kind: 'view', ...viewOf(s.system, sex)! })
  else s.cam({ kind: 'reset' })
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
  useStore.setState({ digest: { playing: false, t: 0 }, nerve: { t0: null }, breath: 'normal', tourDone: false, lymphPump: false, sense: { id: id === 'indra' ? 'lihat' : null, t0: performance.now() / 1000 } })
  const view = viewOf(id)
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

/**
 * Tombol "Kembalikan tampilan": kembali ke bingkai awal persis seperti saat situs dibuka,
 * dari keadaan apa pun (fokus organ, sistem, kuis, ganti model). Saat tur berjalan, kamera
 * kembali ke bingkai pemberhentian yang sedang dibuka.
 */
export function resetView() {
  const s = useStore.getState()
  if (s.tour.active) { goTour(s.tour.step); return }
  if (s.selected) s.select(null)
  if (s.system) s.setSystem(null)
  s.setLayers({ kulit: true, otot: true, tulang: true, organ: true, pembuluh: true, saraf: true })
  s.setXray(false)
  useStore.setState({ digest: { playing: false, t: 0 }, nerve: { t0: null }, breath: 'normal', hovered: null })
  if (s.sheet === 'organ' || s.sheet === 'system') useStore.setState({ sheet: null })
  s.cam({ kind: 'reset' })
}

/** Model yang dipilih pengguna sebelum tur. Tur boleh berganti model untuk pemberhentian tertentu,
 *  tetapi tidak menyimpannya; saat tur selesai model semula dikembalikan. */
let tourSex: Sex | null = null
/** Keadaan sebelum tur dimulai: sesudah tur selesai, sistem dan lapisan yang tadi dipilih pengguna dikembalikan. */
let tourPrev: { system: SystemId | null; layers: Record<string, boolean>; xray: boolean } | null = null

export function startTour() {
  const s = useStore.getState()
  tourSex = s.sex
  tourPrev = { system: s.system, layers: { ...s.layers }, xray: s.xray }
  if (s.system) closeSystem()
  useStore.setState({ tour: { active: true, step: 0 }, sheet: null, selected: null, welcome: false })
  setWelcomeSeen(true)
  goTour(0)
}

export function goTour(step: number) {
  const stop = TOUR[step]
  const s = useStore.getState()
  if (stop.sex && stop.sex !== s.sex) useStore.setState({ sex: stop.sex, hovered: null })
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
  if (tourSex && tourSex !== s.sex) useStore.setState({ sex: tourSex, hovered: null })
  tourSex = null
  const prev = tourPrev
  tourPrev = null
  if (resetView && prev?.system) { openSystem(prev.system); return }
  if (resetView && prev) { s.setLayers(prev.layers as never, true); s.setXray(prev.xray) }
  else { s.setLayers({ kulit: true, otot: true, tulang: true, organ: true, pembuluh: true, saraf: true }); s.setXray(false) }
  if (resetView) s.cam({ kind: 'reset' })
}

/** Memilih organ dari daftar atau pencarian: semua lapisan yang menutupinya dimatikan,
 *  sehingga organ benar-benar tampak dan keadaan lapisan tetap jujur. */
export function focusOrgan(id: string) {
  if (useStore.getState().tour.active) endTour(false)
  const s0 = useStore.getState()
  // organ milik model lain: pindah model dulu
  const sx = ORGAN_MAP[id].sex
  if (sx && sx !== s0.sex) { save('model', sx); useStore.setState({ sex: sx, hovered: null }) }
  if (s0.system && !SYSTEM_MAP[s0.system].organ.includes(id)) closeSystem()
  const s = useStore.getState()
  const o = ORGAN_MAP[id]
  if (o.layer === 'organ') s.setLayers({ kulit: false, otot: false, tulang: false, organ: true })
  // tulang: pembuluh dan saraf yang melintas di atasnya ikut disembunyikan, supaya titik label jatuh di tulang itu sendiri
  else if (o.layer === 'tulang') s.setLayers({ kulit: false, otot: false, tulang: true, organ: false, pembuluh: false, saraf: false })
  // sumsum tulang belakang tampil di dalam ruas-ruas tulang belakang (disamarkan), tanpa organ dan pembuluh di depannya
  else if (id === 'sumsum-tulang-belakang') s.setLayers({ kulit: false, otot: false, tulang: true, organ: false, pembuluh: false, saraf: true })
  else if (o.layer === 'otot') s.setLayers({ kulit: false, otot: true })
  // pembuluh dan saraf letaknya di bawah kulit dan otot: keduanya disembunyikan supaya yang dicari langsung terlihat
  else s.setLayers({ kulit: false, otot: false, tulang: false, [o.layer]: true })
  if (!s.system) s.setXray(false)
  useStore.getState().select(id)
}

/** Ruang bebas di layar berubah (panel atau kartu tur membuka atau menutup): bingkai yang sedang tampil dihitung ulang,
 *  tanpa mengganti apa yang sedang dilihat. Pemberhentian tur memakai sudut pandang tur itu sendiri. */
export function recenter() {
  const s = useStore.getState()
  if (s.tour.active) {
    const stop = TOUR[s.tour.step]
    if (stop.view) s.cam({ kind: 'view', ...stop.view })
    else s.cam({ kind: 'fly', organ: stop.organ })
  } else if (s.selected) s.cam({ kind: 'fly', organ: s.selected })
  else if (s.system && viewOf(s.system, s.sex)) s.cam({ kind: 'view', ...viewOf(s.system, s.sex)! })
  else if (!s.system) s.cam({ kind: 'reset' })
}
