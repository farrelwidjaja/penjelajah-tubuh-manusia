// Label nama di atas model. Posisi dihitung tiap bingkai: label diletakkan di samping tubuh
// dengan garis penunjuk ke titiknya, tidak saling menumpuk, tidak berada di bawah panel,
// dan disembunyikan bila titiknya ada di sisi tubuh yang membelakangi kamera.
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ORGANS } from '../data/organs.ts'
import { SYSTEM_MAP } from '../data/learn.ts'
import type { LayerId, SystemId } from '../data/types.ts'
import { useStore } from '../state/store.ts'
import { openSystem } from '../state/actions.ts'
import { REGISTRY, md } from './materials.ts'
import type { V3 } from './geo.ts'

export const LABEL_AT: Record<string, V3> = {
  kulit: [-0.09, 1.2, 0.08],
  bisep: [0.232, 1.29, 0.05],
  femur: [0.108, 0.72, 0.02],
  ginjal: [0.07, 1.085, -0.07],
  paru: [-0.085, 1.34, 0.045],
  mata: [0.032, 1.638, 0.09],
  'tulang-belakang': [0, 1.2, -0.085],
  rusuk: [0.125, 1.29, 0.06],
  'usus-besar': [0.096, 1.0, 0.035],
  'usus-halus': [-0.03, 0.99, 0.06],
  tengkorak: [0.05, 1.72, 0.04],
  otak: [0.0, 1.72, 0.0],
  diafragma: [-0.085, 1.19, 0.04],
  hati: [-0.08, 1.15, 0.07],
  lambung: [0.07, 1.135, 0.05],
  jantung: [0.03, 1.29, 0.075],
  pankreas: [0.05, 1.1, -0.015],
  limpa: [0.12, 1.16, -0.04],
  tiroid: [0, 1.478, 0.045],
  'kandung-kemih': [0, 0.88, 0.06],
}

type LabelDef = {
  id: string
  nama: string
  at: V3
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
  normal: THREE.Vector3 | null
  wajib: boolean
}

const normalOf = (at: V3, center: boolean) => {
  if (center) return null
  const n = new THREE.Vector3(at[0], 0, at[2])
  return n.length() > 0.035 ? n.normalize() : null
}
const CENTER = new Set(['otak', 'tulang-belakang', 'tengkorak'])

export const LABELS: LabelDef[] = [
  ...ORGANS.map((o) => {
    const at = LABEL_AT[o.id] ?? o.pusat
    return { id: o.id, nama: o.nama, at, layer: o.layer, organ: o.id, normal: normalOf(at, CENTER.has(o.id)), wajib: o.wajib }
  }),
  { id: 'x-arteri', nama: 'Arteri', at: [0.28, 1.02, 0.012] as V3, layer: 'pembuluh' as LayerId, keys: ['arteri'], sys: 'peredaran' as SystemId, normal: null, wajib: false },
  { id: 'x-vena', nama: 'Vena', at: [-0.3, 1.02, -0.012] as V3, layer: 'pembuluh' as LayerId, keys: ['vena'], sys: 'peredaran' as SystemId, normal: null, wajib: false },
  { id: 'x-sumsum', nama: 'Sumsum tulang belakang', at: [0, 1.28, -0.092] as V3, layer: 'saraf' as LayerId, keys: ['saraf'], sys: 'saraf' as SystemId, normal: null, wajib: false },
  { id: 'x-hipofisis', nama: 'Kelenjar hipofisis', at: [0, 1.632, 0.006] as V3, layer: 'organ' as LayerId, keys: ['hipofisis'], sys: 'endokrin' as SystemId, only: 'endokrin' as SystemId, normal: null, wajib: false },
  { id: 'x-adrenal', nama: 'Kelenjar adrenal', at: [-0.064, 1.128, -0.062] as V3, layer: 'organ' as LayerId, keys: ['adrenal'], sys: 'endokrin' as SystemId, normal: null, wajib: false },
  { id: 'x-gonad', nama: 'Kelenjar kelamin (gonad)', at: [-0.058, 0.9, 0.005] as V3, layer: 'organ' as LayerId, keys: ['gonad'], sys: 'endokrin' as SystemId, only: 'endokrin' as SystemId, normal: null, wajib: false },
]

type Box = { x0: number; y0: number; x1: number; y1: number }
const hit = (a: Box, b: Box, pad = 0) => a.x0 - pad < b.x1 && a.x1 + pad > b.x0 && a.y0 - pad < b.y1 && a.y1 + pad > b.y0

export const labelEls: Record<string, HTMLDivElement | null> = {}
const blockers: { boxes: Box[]; at: number } = { boxes: [], at: 0 }

type LState = { shown: boolean; okFrames: number; cand: number; w: number; h: number; measuredAt: number }
const lstate: Record<string, LState> = {}
const occluded: Record<string, boolean> = {}
let occAt = 0
/** Bagian tipis yang tidak dianggap menghalangi label. */
const THIN = new Set(['rusuk', 'pembuluh', 'saraf', 'tulang', 'tulang-belakang', 'ureter', 'kerongkongan', 'adrenal', 'hipofisis', 'gonad'])
const ray = new THREE.Raycaster()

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

const hideEl = (el: HTMLDivElement | null | undefined) => { if (el) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; el.dataset.shown = '0' } }

export function LabelTracker() {
  const camera = useThree((s) => s.camera)
  const scene = useThree((s) => s.scene)
  const size = useThree((s) => s.size)
  const v = useRef(new THREE.Vector3())
  const camPos = useRef(new THREE.Vector3())
  useEffect(() => () => { for (const id in labelEls) hideEl(labelEls[id]) }, [])

  useFrame(() => {
    const s = useStore.getState()
    const now = performance.now()
    if (!s.labels) { for (const l of LABELS) hideEl(labelEls[l.id]); return }
    if (now - blockers.at > 300) {
      blockers.at = now
      blockers.boxes = Array.from(document.querySelectorAll<HTMLElement>('[data-block]')).filter((el) => el.offsetParent !== null).map((el) => {
        const r = el.getBoundingClientRect()
        return { x0: r.left - 4, y0: r.top - 4, x1: r.right + 4, y1: r.bottom + 4 }
      })
    }
    const canvasRect = (document.querySelector('.scene-canvas') as HTMLElement | null)?.getBoundingClientRect()
    const ox = canvasRect?.left ?? 0
    const oy = canvasRect?.top ?? 0
    const W = window.innerWidth, H = window.innerHeight
    camera.getWorldPosition(camPos.current)
    const opOf: Record<string, number> = {}
    const pickOf: Record<string, boolean> = {}
    const opKey: Record<string, number> = {}
    let outer = 0
    for (const m of REGISTRY) {
      const d = md(m)
      opKey[d.key] = m.visible ? d.cur * d.alphaMul : 0
      if (d.organ) { opOf[d.organ] = Math.max(opOf[d.organ] ?? 0, m.visible ? d.cur : 0); pickOf[d.organ] = (pickOf[d.organ] ?? false) || d.pickable }
      if (!s.xray && d.cur > 0.9) {
        if (d.layer === 'kulit') outer = Math.max(outer, 2)
        else if (d.layer === 'otot' && d.part === 'otot') outer = Math.max(outer, 1)
      }
    }
    const skullCovers = (opOf['tengkorak'] ?? 0) > 0.9 && !s.xray
    const sys = s.system ? SYSTEM_MAP[s.system] : null
    const camDist = camPos.current.distanceTo(new THREE.Vector3(0, 0.92, 0))
    const near = Math.min(camDist, 3)
    const toCam = new THREE.Vector3()

    // label yang titiknya tertutup bagian lain disembunyikan (dicek beberapa kali per detik)
    if (now - occAt > 220) {
      occAt = now
      const body = scene.getObjectByName('tubuh')
      const meshes: THREE.Object3D[] = []
      body?.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
        if ((o as THREE.Mesh).isMesh && m && m.visible && md(m).cur > 0.85 && !THIN.has(md(m).organ ?? md(m).part ?? '')) meshes.push(o)
      })
      for (const l of LABELS) {
        const target = new THREE.Vector3(...l.at)
        const dir = target.clone().sub(camPos.current)
        const len = dir.length()
        ray.set(camPos.current, dir.normalize())
        ray.far = len - 0.012
        const hits = ray.intersectObjects(meshes, false)
        occluded[l.id] = hits.some((h) => {
          const d = md((h.object as THREE.Mesh).material as THREE.Material)
          const own = l.organ ? d.organ === l.organ : l.keys?.includes(d.key)
          return !own && h.distance < len - 0.03
        })
      }
    }

    // titik tengah tubuh di layar, untuk menentukan sisi kiri atau kanan label
    const halfW = (y: number) => (y > 1.55 ? 0.1 : y > 0.85 ? 0.19 : 0.15)
    const cands: { l: LabelDef; x: number; y: number; bx: number; ex: number; pri: number; alpha: number }[] = []
    for (const l of LABELS) {
      const st = (lstate[l.id] ??= { shown: false, okFrames: 0, cand: -1, w: 0, h: 0, measuredAt: 0 })
      const focus = !!l.organ && s.selected === l.organ
      let ok: boolean
      if (l.organ) {
        ok = (opOf[l.organ] ?? 0) > 0.4 && pickOf[l.organ] !== false
        const rank = l.layer === 'kulit' ? 2 : l.layer === 'otot' ? 1 : 0
        if (l.organ === 'mata') { if (outer >= 2 && (opOf['mata'] ?? 0) < 0.4) ok = false }
        else if (rank < outer) ok = false
        if (l.organ === 'otak' && skullCovers) ok = false
      } else {
        ok = Math.max(...(l.keys ?? []).map((k) => opKey[k] ?? 0)) > 0.4 && outer === 0
        if (l.only && s.system !== l.only) ok = false
        if (sys && l.sys !== s.system && !(l.id === 'x-adrenal' && s.system === 'kemih')) ok = false
      }
      if (occluded[l.id] && l.layer !== 'kulit') ok = false
      // sisi tubuh yang membelakangi kamera: labelnya tidak ditampilkan
      if (l.normal) {
        toCam.set(camPos.current.x - l.at[0], 0, camPos.current.z - l.at[2]).normalize()
        if (toCam.dot(l.normal) < -0.2) ok = false
      }
      v.current.set(...l.at)
      const dist = v.current.distanceTo(camPos.current)
      v.current.project(camera)
      if (v.current.z > 1 || v.current.z < -1) ok = false
      const x = (v.current.x * 0.5 + 0.5) * size.width + ox
      const y = (-v.current.y * 0.5 + 0.5) * size.height + oy
      v.current.set(0, l.at[1], 0).project(camera)
      const bx = (v.current.x * 0.5 + 0.5) * size.width + ox
      // tepi tubuh di layar pada ketinggian titik ini, supaya label bisa diletakkan di luar tubuh
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
      v.current.set(right.x * halfW(l.at[1]), l.at[1], right.z * halfW(l.at[1])).project(camera)
      const ex = Math.abs((v.current.x * 0.5 + 0.5) * size.width + ox - bx)
      const fade = THREE.MathUtils.clamp(1 - (dist - near * 0.9) / (near * 0.9), 0.45, 1)
      if (focus) ok = (opOf[l.organ!] ?? 0) > 0.05 && Math.abs(v.current.z) <= 1 && !(l.normal && toCam.dot(l.normal) < -0.6)
      if (!ok) { st.okFrames = 0; continue }
      const pri = (focus ? 1000 : 0) + (l.organ && s.hovered === l.organ ? 500 : 0) + (sys && l.organ && sys.organ.includes(l.organ) ? 200 : 0) + (l.wajib ? 20 : 0) + (l.organ ? 0 : -5) - dist * 10
      cands.push({ l, x, y, bx, ex, pri, alpha: focus ? 1 : fade })
    }
    cands.sort((a, b) => b.pri - a.pri)
    // jumlah label dibatasi supaya model tidak tertutup tulisan
    v.current.set(0, 1.75, 0).project(camera)
    const topY = v.current.y
    v.current.set(0, 0.0, 0).project(camera)
    const bodyPx = Math.abs(topY - v.current.y) * 0.5 * size.height
    const cap = Math.max(4, Math.min(W < 480 ? 5 : W < 760 ? 6 : 10, Math.round(bodyPx / 70)))
    const placed: Box[] = []
    const dots: { x: number; y: number }[] = cands.slice(0, cap).map((c) => ({ x: c.x, y: c.y }))
    const shownNow = new Set<string>()
    for (const c of cands) {
      if (shownNow.size >= cap) break
      const el = labelEls[c.l.id]
      const st = lstate[c.l.id]
      if (!el) continue
      if (!st.w || now - st.measuredAt > 1000) { st.w = el.offsetWidth || 90; st.h = el.offsetHeight || 28; st.measuredAt = now }
      const w = st.w, h = st.h
      const side = Math.abs(c.x - c.bx) < 6 ? (c.l.at[0] >= 0 ? 1 : -1) * (camPos.current.z >= 0 ? -1 : 1) : Math.sign(c.x - c.bx)
      // calon posisi: ke samping luar tubuh dulu, makin jauh, lalu ke atas dan ke bawah
      const opts: [number, number][] = []
      const out = Math.max(16, c.ex - Math.abs(c.x - c.bx) + 14)
      for (const g of [out, out + 45, out + 95]) for (const dy of [0, -(h + 6), h + 6]) opts.push([side * (w / 2 + g), dy])
      const outB = Math.max(16, c.ex + Math.abs(c.x - c.bx) + 14)
      for (const g of [outB, outB + 45]) for (const dy of [0, -(h + 6), h + 6]) opts.push([-side * (w / 2 + g), dy])
      for (const g of [16, 50]) opts.push([side * (w / 2 + g), 0])
      opts.push([0, -(h / 2 + 16)], [0, h / 2 + 16])
      let chosen = -1
      let box: Box | null = null
      const order = st.cand >= 0 && st.cand < opts.length ? [st.cand, ...opts.map((_, i) => i).filter((i) => i !== st.cand)] : opts.map((_, i) => i)
      for (const i of order) {
        const [dx, dy] = opts[i]
        const cx = c.x + dx, cy = c.y + dy
        const b = { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 }
        if (b.x0 < 4 || b.y0 < 4 || b.x1 > W - 4 || b.y1 > H - 4) continue
        if (placed.some((p) => hit(p, b, 4))) continue
        if (blockers.boxes.some((p) => hit(p, b))) continue
        // label tidak boleh menutupi titik label lain
        if (dots.some((d) => !(d.x === c.x && d.y === c.y) && d.x > b.x0 - 4 && d.x < b.x1 + 4 && d.y > b.y0 - 4 && d.y < b.y1 + 4)) continue
        // titik penunjuk juga tidak boleh tertutup panel
        if (blockers.boxes.some((p) => c.x > p.x0 && c.x < p.x1 && c.y > p.y0 && c.y < p.y1)) continue
        chosen = i; box = b; break
      }
      if (chosen < 0 || !box) { st.okFrames = 0; continue }
      st.okFrames++
      // jeda kecil sebelum muncul supaya label tidak berkedip
      const wantShow = st.shown || st.okFrames >= 6 || s.softMode
      if (!wantShow) continue
      st.shown = true
      st.cand = chosen
      placed.push(box)
      shownNow.add(c.l.id)
      el.style.transform = `translate(${Math.round(box.x0)}px, ${Math.round(box.y0)}px)`
      el.style.opacity = String(c.alpha)
      el.style.pointerEvents = 'auto'
      el.dataset.shown = '1'
      const dot = el.children[1] as HTMLElement
      const line = el.children[0] as HTMLElement
      const px = c.x - box.x0, py = c.y - box.y0
      dot.style.transform = `translate(${Math.round(px - 4)}px, ${Math.round(py - 4)}px)`
      // garis penunjuk dari titik ke tepi label terdekat
      const qx = Math.min(Math.max(px, 0), w), qy = Math.min(Math.max(py, 0), h)
      const len = Math.hypot(qx - px, qy - py)
      if (len > 6) {
        line.style.width = `${Math.round(len)}px`
        line.style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px) rotate(${Math.atan2(qy - py, qx - px)}rad)`
        line.style.opacity = '1'
      } else line.style.opacity = '0'
    }
    for (const l of LABELS) {
      if (shownNow.has(l.id)) continue
      const st = lstate[l.id]
      if (st) st.shown = false
      hideEl(labelEls[l.id])
    }
  })
  return null
}
