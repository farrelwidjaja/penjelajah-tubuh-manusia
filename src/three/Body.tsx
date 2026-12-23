import { useEffect, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { ORGAN_MAP, partOf } from '../data/organs.ts'
import { bodyPartStages, builtParts, STAGE_COUNT, type Part } from './bodyParts.ts'
import { REGISTRY, md } from './materials.ts'
import { focusSystem } from './focusCtx.ts'
import { useStore, reducedMotion } from '../state/store.ts'
import { SYSTEM_MAP, TOUR } from '../data/learn.ts'
import type { LayerId } from '../data/types.ts'
import { animState } from './animState.ts'
import { LABELS } from '../ui/LabelLayer.tsx'

const XRAY: Record<LayerId, number> = { kulit: 0.13, otot: 0.2, tulang: 0.38, organ: 1, pembuluh: 1, saraf: 1 }
const ACCENT = new THREE.Color('#ff9f43')
const GHOST_SPINE = new Set(['ruas-leher', 'ruas-dada', 'ruas-pinggang', 'panggul', 'panggul-p'])
/** Tengkorak sebagai bayangan acuan saat indra kepala atau kelenjar di dasar otak dibuka, supaya mata, hidung, lidah, telinga,
 *  dan hipofisis terbaca menempel di kepala, bukan melayang. */
const HEAD_GHOST = new Set(['tengkorak', 'tengkorak-rongga', 'gigi', 'sela-tursika'])
const HEAD_FOCUS = new Set(['mata', 'telinga', 'hidung', 'lidah', 'tonsil', 'saraf-optik', 'hipofisis', 'hipotalamus', 'pineal'])
const LOCAL = new Set(['jantung', 'diafragma', 'paru-kiri', 'paru-kanan'])

/** Organ yang menghalangi organ yang sedang difokus dari arah kamera; dibuat samar supaya organ itu terlihat. */
const focusOcc = new Set<THREE.Material>()
const occRay = new THREE.Raycaster()
const BACK_NERVE = new Set(['sumsum-tulang-belakang', 'cauda-equina', 'saraf-skiatik'])
const THIN_OCC = new Set(['rusuk', 'skrotum', 'adrenal', 'hipofisis'])
let occCheckAt = 0

export const animGroups: Record<string, THREE.Group | null> = {}

function PartMesh({ p }: { p: Part }) {
  const pivot = p.pivot
  if (p.anim && pivot) {
    const local = LOCAL.has(p.anim)
    return (
      <group position={pivot} ref={(g) => { if (g) { const list = (g.userData.anim = p.anim); animGroups[`${p.key}`] = g; void list } }} name={`anim:${p.anim}`}>
        <mesh geometry={p.geo} material={p.mat} renderOrder={p.order ?? 3} position={local ? [0, 0, 0] : [-pivot[0], -pivot[1], -pivot[2]]} name={p.key} />
      </group>
    )
  }
  return <mesh geometry={p.geo} material={p.mat} renderOrder={p.order ?? 3} name={p.key} />
}

/** Bagian yang ikut disorot saat sebuah sistem dipilih. */
function inSystem(m: THREE.MeshStandardMaterial, sys: ReturnType<typeof useStore.getState>['system']) {
  if (!sys) return true
  const info = SYSTEM_MAP[sys]
  const d = md(m)
  if (d.organ && (info.organ.includes(d.organ) || info.organ.includes(ORGAN_MAP[d.organ]?.induk ?? ''))) return true
  if (d.part && info.bagian.includes(d.part)) return true
  return false
}

export function Body() {
  const [parts, setParts] = useState<Part[]>(() => builtParts() ?? [])
  // dibangun bertahap supaya kulit sudah tampil sementara organ masih disusun
  useEffect(() => {
    const done = builtParts()
    if (done) { useStore.setState({ ready: true, loadStage: { n: STAGE_COUNT, total: STAGE_COUNT, teks: '' } }); return }
    const g = bodyPartStages()
    let alive = true
    let n = 0
    const step = () => {
      if (!alive) return
      const r = g.next()
      n++
      if (r.done) { setParts([...r.value]); useStore.setState({ ready: true, loadStage: { n: STAGE_COUNT, total: STAGE_COUNT, teks: '' } }); return }
      setParts([...r.value.parts])
      useStore.setState({ loadStage: { n, total: STAGE_COUNT, teks: r.value.teks } })
      setTimeout(step, 30)
    }
    const t = setTimeout(step, 0)
    return () => { alive = false; clearTimeout(t) }
  }, [])
  const root = useRef<THREE.Group>(null)

  useFrame((state, dt) => {
    const s = useStore.getState()
    const nowMs = performance.now()
    if (nowMs - occCheckAt > 200) {
      occCheckAt = nowMs
      focusOcc.clear()
      const at = s.selected ? LABELS.find((l) => l.organ === s.selected)?.at : undefined
      if (at && root.current && s.layers.organ) {
        const cam = state.camera.getWorldPosition(new THREE.Vector3())
        const target = new THREE.Vector3(...at)
        const dir = target.clone().sub(cam)
        const len = dir.length()
        occRay.set(cam, dir.normalize())
        occRay.far = len - 0.01
        const cands: THREE.Object3D[] = []
        root.current.traverse((o) => {
          const mesh = o as THREE.Mesh
          if (!mesh.isMesh) return
          const d = md(mesh.material as THREE.Material)
          if ((d.layer !== 'organ' && d.layer !== 'tulang') || (d.sex && d.sex !== s.sex) || !d.organ || THIN_OCC.has(d.organ)) return
          if (partOf(d.organ, s.selected) || partOf(s.selected, d.organ)) return
          cands.push(o)
        })
        for (const h of occRay.intersectObjects(cands, false)) if (h.distance < len - 0.02) focusOcc.add((h.object as THREE.Mesh).material as THREE.Material)
      }
    }
    const rm = reducedMotion(s)
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 7)
    const t = state.clock.elapsedTime
    const focus = s.selected
    const hover = s.hovered
    // lapisan luar yang benar-benar menutup: bagian di dalamnya tidak perlu digambar
    let skinCur = 0, muscleCur = 0
    for (const m of REGISTRY) { const d = md(m); if (d.sex && d.sex !== s.sex) continue; if (d.organ === 'kulit') skinCur = Math.max(skinCur, d.cur); if (d.part === 'otot') muscleCur = Math.max(muscleCur, d.cur) }
    const coveredBy = !s.xray && skinCur > 0.985 ? 2 : !s.xray && muscleCur > 0.985 ? 1 : 0
    // arah kamera terhadap tubuh: saraf yang berada di sisi punggung digambar samar bila tubuh dilihat dari depan,
    // supaya sumsum dan saraf skiatik tidak tampak seolah menembus perut dan paha depan
    const camZ = state.camera.position.clone().sub(new THREE.Vector3(0, 0.9, 0)).normalize().z
    for (const m of REGISTRY) {
      const d = md(m)
      let target = s.layers[d.layer] ? (s.xray ? XRAY[d.layer] : 1) : 0
      // otak berwarna saraf hanya dipakai saat lapisan organ mati, supaya tampilan saraf tidak kosong
      if (d.key === 'otak-saraf' && s.layers.organ) target = 0
      // bagian milik model lain tidak digambar sama sekali
      if (d.sex && d.sex !== s.sex) target = 0
      let dimmed = false
      if (s.system && target > 0) {
        if (!inSystem(m, s.system)) {
          dimmed = true
          target = d.layer === 'kulit' ? Math.min(target, 0.08) : d.organ === 'kelenjar-getah-bening' || d.part === 'limfa' ? Math.min(target, 0.035) : Math.min(target, 0.14)
        } else if (d.layer !== 'kulit' && (d.layer !== 'tulang' || s.system === 'rangka')) target = 1 // anggota sistem tampil utuh walau mode tembus pandang menyala
      }
      // pemberhentian tur untuk sistem organ hanya menampilkan sistem itu: organ dari sistem lain (misalnya jantung, hati, usus,
      // dan kandung kemih di pemberhentian Pernapasan) disamarkan hampir hilang, tulang tinggal bayangan tipis sebagai acuan
      const tourStop = s.tour.active ? TOUR[s.tour.step] : undefined
      const ctxSys = tourStop?.sistem ?? focusSystem(s)
      if (ctxSys && ctxSys !== 'rangka' && ctxSys !== 'otot' && target > 0 && d.layer !== 'kulit' && !inSystem(m, ctxSys) && !(focus && (d.organ === focus || partOf(d.organ, focus)))) {
        target = Math.min(target, d.layer === 'tulang' ? 0.12 : 0.04); dimmed = true
      }
      // bayangan tubuh: saat kulit dimatikan, siluet kulit tetap samar sebagai acuan letak
      if (target === 0 && d.layer === 'kulit' && !(d.sex && d.sex !== s.sex) && (s.system || s.tour.active || s.layers.organ || s.layers.tulang || s.layers.saraf || s.layers.pembuluh)) { target = 0.07; dimmed = true }
      // sistem saraf: tulang belakang dan panggul tampil samar supaya sumsum tulang belakang terbaca berada di dalam salurannya
      if (target === 0 && s.system === 'saraf' && GHOST_SPINE.has(d.key) && !(d.sex && d.sex !== s.sex)) { target = 0.3; dimmed = true }
      const headCtx = s.system === 'indra' || s.system === 'endokrin' || (!!s.selected && HEAD_FOCUS.has(s.selected))
      if (headCtx && HEAD_GHOST.has(d.key) && target < 0.3 && !(d.sex && d.sex !== s.sex)) { target = 0.3; dimmed = true }
      // saat hipofisis atau hipotalamus dipilih, sela tursika (dengan sayap tulang baji dan klivus yang menyatu ke dasar tengkorak)
      // ditampilkan padat, supaya kelenjar terlihat duduk di ceruk tulangnya, bukan melayang
      if ((s.selected === 'hipofisis' || s.selected === 'hipotalamus') && d.key === 'sela-tursika') { target = 1; dimmed = false }
      if (headCtx && d.layer === 'kulit' && target < 0.13 && !(d.sex && d.sex !== s.sex) && !s.tour.active) { target = 0.13; dimmed = true }
      // sumsum tulang belakang dipilih: ruas tulang belakang dan panggul tampil tembus pandang di sekelilingnya
      // cukup pekat (0,5) supaya dari depan sumsum terbaca di belakang badan ruas, di dalam salurannya, bukan di depannya
      // ruas pinggang dan panggul lebih tipis lagi, supaya untaian cauda equina di bawah ujung sumsum terlihat dari belakang
      if (target > 0.5 && s.selected === 'sumsum-tulang-belakang' && GHOST_SPINE.has(d.key)) { target = d.key === 'panggul' || d.key === 'panggul-p' ? 0.22 : d.key === 'ruas-pinggang' ? 0.28 : 0.5; dimmed = true }
      if (target > 0.12 && s.selected === 'sumsum-tulang-belakang' && d.layer === 'tulang' && !GHOST_SPINE.has(d.key)) { target = 0.12; dimmed = true }
      if (target > 0.3 && camZ > 0.3 && BACK_NERVE.has(d.key) && !(focus && (d.organ === focus || partOf(d.organ, focus)))) { target = 0.3 }
      if (focusOcc.has(m) && target > 0) { target = Math.min(target, 0.16); dimmed = true }
      // kelenjar susu terletak di depan dada; saat organ lain atau sistem lain dibuka, ia disamarkan supaya paru-paru dan jantung terlihat
      if (d.organ === 'kelenjar-susu' && target > 0 && ((s.selected && s.selected !== 'kelenjar-susu') || (s.system && s.system !== 'reproduksi'))) { target = Math.min(target, 0.18); dimmed = true }
      if (s.tour.active && focus && target > 0 && d.organ !== focus && d.layer !== 'kulit' && s.xray) target = Math.min(target, d.layer === 'tulang' ? 0.35 : 1)
      d.cur += (target - d.cur) * (s.softMode || (d.sex && d.sex !== s.sex) || (d.sex && d.cur === 0) ? 1 : k)
      if (Math.abs(target - d.cur) < 0.002) d.cur = target
      const op = d.cur * d.alphaMul
      const transparent = op < 0.995
      if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true }
      m.opacity = op
      m.depthWrite = op > 0.7
      const rank = d.layer === 'kulit' ? 2 : d.layer === 'otot' ? 1 : 0
      const hidden = rank < coveredBy && d.organ !== 'mata'
      m.visible = op > 0.01 && !hidden
      d.pickable = op > 0.42 && !dimmed
      // sorotan
      const isFocus = partOf(d.organ, focus)
      const isHover = partOf(d.organ, hover) && !isFocus
      if (isFocus) {
        const pulse = rm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3)
        m.emissive.copy(ACCENT).multiplyScalar(0.06 + 0.07 * pulse)
      } else if (isHover) m.emissive.copy(ACCENT).multiplyScalar(0.06)
      else m.emissive.copy(d.baseEmissive)
    }
    animState.time = t
  })

  const pick = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    for (const hit of e.intersections) {
      const m = (hit.object as THREE.Mesh).material as THREE.MeshStandardMaterial
      if (!m || !m.userData) continue
      const d = md(m)
      if (!d.pickable) continue
      return d
    }
    return null
  }

  return (
    <group
      ref={root}
      name="tubuh"
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta > 6) return
        const s = useStore.getState()
        if (s.tour.active) return
        const d = pick(e)
        if (!d) return
        if (d.organ) s.select(d.organ)
        else {
          const sys = d.part === 'tulang' ? 'rangka' : d.part === 'otot' ? 'otot' : d.part === 'pembuluh' ? 'peredaran' : d.part === 'saraf' ? 'saraf' : d.part === 'kerongkongan' ? 'pencernaan' : d.part === 'ureter' ? 'kemih' : d.part === 'limfa' ? 'limfatik' : null
          if (sys) s.setSystem(sys)
        }
      }}
      onPointerMove={(e) => {
        const d = pick(e)
        const id = d?.organ ?? null
        if (useStore.getState().hovered !== id) useStore.setState({ hovered: id })
        document.body.style.cursor = d ? 'pointer' : ''
      }}
      onPointerOut={() => { useStore.setState({ hovered: null }); document.body.style.cursor = '' }}
    >
      {parts.map((p) => <PartMesh key={p.key} p={p} />)}
    </group>
  )
}
