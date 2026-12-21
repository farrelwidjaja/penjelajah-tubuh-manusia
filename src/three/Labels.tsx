// Label nama organ di atas model. Posisi dihitung tiap bingkai, tabrakan dihindari,
// dan label tidak boleh berada di bawah panel atau tombol.
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ORGANS } from '../data/organs.ts'
import { SYSTEM_MAP } from '../data/learn.ts'
import { useStore } from '../state/store.ts'
import { REGISTRY, md } from './materials.ts'
import type { V3 } from './geo.ts'

export const LABEL_AT: Record<string, V3> = {
  kulit: [-0.13, 1.06, 0.095],
  bisep: [0.232, 1.29, 0.05],
  femur: [0.112, 0.72, 0.02],
  ginjal: [0.066, 1.09, -0.07],
  paru: [-0.085, 1.34, 0.045],
  mata: [0.032, 1.638, 0.09],
  'tulang-belakang': [0, 1.26, -0.1],
  rusuk: [0.125, 1.29, 0.06],
  'usus-besar': [0.098, 1.0, 0.035],
  'usus-halus': [-0.03, 0.99, 0.065],
  tengkorak: [0.05, 1.72, 0.04],
  otak: [0.0, 1.72, 0.0],
  diafragma: [-0.12, 1.175, 0.05],
  hati: [-0.08, 1.15, 0.07],
  lambung: [0.075, 1.14, 0.06],
  jantung: [0.03, 1.29, 0.075],
  pankreas: [0.06, 1.1, -0.02],
  limpa: [0.12, 1.16, -0.04],
  tiroid: [0, 1.478, 0.045],
  'kandung-kemih': [0, 0.885, 0.065],
}

type Box = { x0: number; y0: number; x1: number; y1: number }
const hit = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

export const labelEls: Record<string, HTMLDivElement | null> = {}
const blockers: { boxes: Box[]; at: number } = { boxes: [], at: 0 }

type LState = { shown: boolean; okFrames: number; badFrames: number; slot: number; w: number; h: number }
const lstate: Record<string, LState> = {}
const occluded: Record<string, boolean> = {}
let occAt = 0
/** Bagian tipis yang tidak dianggap menghalangi label. */
const THIN = new Set(['rusuk', 'pembuluh', 'saraf', 'tulang', 'tulang-belakang', 'ureter', 'kerongkongan', 'endokrin'])
const ray = new THREE.Raycaster()

/** Lapisan label (DOM), diletakkan di luar kanvas. */
export function LabelLayer() {
  const selected = useStore((s) => s.selected)
  return (
    <div className="labels" aria-hidden="true">
      {ORGANS.map((o) => (
        <div
          key={o.id}
          ref={(el) => { labelEls[o.id] = el }}
          className={'label' + (selected === o.id ? ' is-focus' : '')}
          onClick={() => useStore.getState().select(o.id)}
        >
          <span className="label-dot" />
          <span className="label-text">{o.nama}</span>
        </div>
      ))}
    </div>
  )
}

const SLOTS = [
  [0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1],
] as const

export function LabelTracker() {
  const camera = useThree((s) => s.camera)
  const scene = useThree((s) => s.scene)
  const size = useThree((s) => s.size)
  const v = useRef(new THREE.Vector3())
  const camPos = useRef(new THREE.Vector3())
  useEffect(() => () => { for (const id in labelEls) { const el = labelEls[id]; if (el) el.style.opacity = '0' } }, [])

  useFrame(() => {
    const s = useStore.getState()
    const now = performance.now()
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
    camera.getWorldPosition(camPos.current)
    const opOf: Record<string, number> = {}
    const pickOf: Record<string, boolean> = {}
    let outer = 0
    for (const m of REGISTRY) {
      const d = md(m)
      if (d.organ) { opOf[d.organ] = Math.max(opOf[d.organ] ?? 0, d.cur); pickOf[d.organ] = (pickOf[d.organ] ?? false) || d.pickable }
      if (!s.xray && d.cur > 0.9) {
        if (d.layer === 'kulit') outer = Math.max(outer, 2)
        else if (d.layer === 'otot' && d.part === 'otot') outer = Math.max(outer, 1)
      }
    }
    const skullCovers = (opOf['tengkorak'] ?? 0) > 0.9 && !s.xray
    const sys = s.system ? SYSTEM_MAP[s.system] : null
    const camDist = camera.position.length() > 0 ? camPos.current.distanceTo(new THREE.Vector3(0, 0.92, 0)) : 3
    const near = Math.min(camDist, 3)

    // label yang titiknya tertutup bagian lain disembunyikan (dicek beberapa kali per detik)
    if (now - occAt > 220) {
      occAt = now
      const body = scene.getObjectByName('tubuh')
      const meshes: THREE.Object3D[] = []
      body?.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
        if ((o as THREE.Mesh).isMesh && m && m.visible && md(m).cur > 0.85 && !THIN.has(md(m).organ ?? md(m).part ?? '')) meshes.push(o)
      })
      for (const o of ORGANS) {
        const at = LABEL_AT[o.id] ?? o.pusat
        const target = new THREE.Vector3(at[0], at[1], at[2])
        const dir = target.clone().sub(camPos.current)
        const len = dir.length()
        ray.set(camPos.current, dir.normalize())
        ray.far = len - 0.012
        const hits = ray.intersectObjects(meshes, false)
        occluded[o.id] = hits.some((h) => {
          const d = md((h.object as THREE.Mesh).material as THREE.Material)
          return d.organ !== o.id && h.distance < len - 0.03
        })
      }
    }
    const cands: { id: string; x: number; y: number; pri: number; alpha: number }[] = []
    for (const o of ORGANS) {
      const st = (lstate[o.id] ??= { shown: false, okFrames: 0, badFrames: 0, slot: 0, w: 0, h: 0 })
      const focus = s.selected === o.id
      let ok = (opOf[o.id] ?? 0) > 0.4 && pickOf[o.id] !== false
      const rank = o.layer === 'kulit' ? 2 : o.layer === 'otot' ? 1 : 0
      if (o.id === 'mata') { if (outer >= 2 && (opOf['mata'] ?? 0) < 0.4) ok = false }
      else if (rank < outer) ok = false
      if (o.id === 'otak' && skullCovers) ok = false
      if (occluded[o.id] && o.layer !== 'kulit') ok = false
      if (s.selected && !focus && s.selected !== null && camDist < 1.2) {
        // saat diperbesar, tampilkan hanya label yang dekat organ terpilih
      }
      const at = LABEL_AT[o.id] ?? o.pusat
      v.current.set(at[0], at[1], at[2])
      const dist = v.current.distanceTo(camPos.current)
      v.current.project(camera)
      if (v.current.z > 1 || v.current.z < -1) ok = false
      const x = (v.current.x * 0.5 + 0.5) * size.width + ox
      const y = (-v.current.y * 0.5 + 0.5) * size.height + oy
      // memudar halus untuk label yang jauh dari kamera
      const fade = THREE.MathUtils.clamp(1 - (dist - near * 0.9) / (near * 0.9), 0.35, 1)
      if (focus) ok = (opOf[o.id] ?? 0) > 0.05 && v.current.z <= 1
      if (!ok) { st.okFrames = 0; continue }
      const pri = (focus ? 1000 : 0) + (s.hovered === o.id ? 500 : 0) + (sys && sys.organ.includes(o.id) ? 200 : 0) + (o.wajib ? 20 : 0) - dist * 10
      cands.push({ id: o.id, x, y, pri, alpha: focus ? 1 : fade })
    }
    cands.sort((a, b) => b.pri - a.pri)
    const placed: Box[] = []
    const shownNow = new Set<string>()
    for (const c of cands) {
      const el = labelEls[c.id]
      const st = lstate[c.id]
      if (!el) continue
      if (!st.w) { st.w = el.offsetWidth || 90; st.h = el.offsetHeight || 28 }
      const w = st.w, h = st.h
      let chosen = -1
      let box: Box | null = null
      const order = [st.slot, ...SLOTS.map((_, i) => i).filter((i) => i !== st.slot)]
      for (const i of order) {
        const [sx, sy] = SLOTS[i]
        const cx = c.x + sx * (w / 2 + 10)
        const cy = c.y + sy * (h / 2 + 8)
        const b = { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 }
        if (b.x0 < 2 || b.y0 < 2 || b.x1 > window.innerWidth - 2 || b.y1 > window.innerHeight - 2) continue
        if (placed.some((p) => hit(p, b))) continue
        if (blockers.boxes.some((p) => hit(p, b))) continue
        // titik penunjuk juga tidak boleh tertutup panel
        if (blockers.boxes.some((p) => c.x > p.x0 && c.x < p.x1 && c.y > p.y0 && c.y < p.y1)) continue
        chosen = i; box = b; break
      }
      if (chosen < 0 || !box) { st.badFrames++; st.okFrames = 0 } else { st.okFrames++; st.badFrames = 0 }
      // jeda kecil sebelum muncul atau hilang supaya label tidak berkedip
      const wantShow = chosen >= 0 && (st.shown || st.okFrames >= 6 || useStore.getState().softMode)
      if (wantShow && box) {
        st.shown = true
        st.slot = chosen
        placed.push(box)
        shownNow.add(c.id)
        el.style.transform = `translate(${Math.round(box.x0)}px, ${Math.round(box.y0)}px)`
        el.style.opacity = String(c.alpha)
        el.style.pointerEvents = 'auto'
        el.dataset.slot = String(chosen)
        const [sx, sy] = SLOTS[chosen]
        const dot = el.firstElementChild as HTMLElement
        dot.style.transform = `translate(${Math.round(c.x - box.x0 - 4)}px, ${Math.round(c.y - box.y0 - 4)}px)`
        void sx; void sy
      } else if (st.shown && st.badFrames < 8 && box === null && placed.length >= 0) {
        // tetap di tempat lama sebentar, tapi jangan menumpuk: sembunyikan bila tempat lamanya kini terpakai
        st.shown = false
      }
    }
    for (const o of ORGANS) {
      if (shownNow.has(o.id)) continue
      const el = labelEls[o.id]
      const st = lstate[o.id]
      if (st) st.shown = false
      if (el) { el.style.opacity = '0'; el.style.pointerEvents = 'none' }
    }
  })
  return null
}
