// Label nama di atas model. Posisi dihitung tiap bingkai: label diletakkan di samping tubuh
// dengan garis penunjuk ke titiknya, tidak saling menumpuk, tidak berada di bawah panel,
// dan disembunyikan bila titiknya ada di sisi tubuh yang membelakangi kamera.
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ORGAN_MAP, partOf } from '../data/organs.ts'
import { SYSTEM_MAP, TOUR } from '../data/learn.ts'
import { useStore } from '../state/store.ts'
import { REGISTRY, md } from './materials.ts'
import { focusSystem } from './focusCtx.ts'
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh'

export { LABEL_AT } from './labelAnchors.ts'
import { LABELS, labelEls, type LabelDef } from '../ui/LabelLayer.tsx'
import { FACE_MIN, FACE_DIR, MIRROR } from './labelAnchors.ts'

const LABEL_BONUS: Record<string, number> = { 'vena-porta': 60, uterus: 40, vagina: 40 }
// tetangga langsung organ yang dipilih: saat Ginjal dicari, kubah diafragma tepat di atasnya ikut diberi label sebagai acuan letak
const NEIGHBOR_BONUS: Record<string, Record<string, number>> = { ginjal: { diafragma: 120 } }

function inTourSys(id: string, sys: string) {
  // pemberhentian bisa membatasi labelnya ke organ yang dibahas teksnya
  const stop = useStore.getState().tour.active ? TOUR[useStore.getState().tour.step] : undefined
  if (stop?.labelHanya) return stop.labelHanya.includes(id)
  if (stop?.labelTanpa?.includes(id)) return false
  const o = ORGAN_MAP[id]
  if (!o || !o.systems.includes(sys as never)) return false
  const list = SYSTEM_MAP[sys as keyof typeof SYSTEM_MAP]?.organ ?? []
  // bagian kecil (misalnya ibu jari) hanya diberi label di tur bila tercantum sendiri di daftar sistem itu
  if (o.induk) return list.includes(id)
  return o.systems[0] === sys || list.includes(id)
}

type Box = { x0: number; y0: number; x1: number; y1: number }
const hit = (a: Box, b: Box, pad = 0) => a.x0 - pad < b.x1 && a.x1 + pad > b.x0 && a.y0 - pad < b.y1 && a.y1 + pad > b.y0

const blockers: { boxes: Box[]; at: number } = { boxes: [], at: 0 }

type LState = { shown: boolean; okFrames: number; cand: number; w: number; h: number; measuredAt: number }
const lstate: Record<string, LState> = {}
let headRelayout = false
const occluded: Record<string, boolean> = {}
let occAt = 0
/** Bagian tipis yang tidak dianggap menghalangi label. */
const THIN = new Set(['pembuluh', 'saraf', 'ureter', 'kerongkongan', 'limfa'])
const ray = new THREE.Raycaster()
;(ray as THREE.Raycaster & { firstHitOnly?: boolean }).firstHitOnly = true
/** Pohon pembatas (BVH) dibuat untuk tiap geometri penghalang supaya pemeriksaan sinar cepat (sekitar 0,2 ms per sinar,
 *  bukan 20 ms). Seluruh tubuh selesai dalam sekali jalan (sekitar 0,2 detik), tanpa mengubah geometri aslinya (indirect). */
function ensureBVH(m: THREE.Mesh, until: number) {
  const g = m.geometry as THREE.BufferGeometry & { boundsTree?: unknown }
  if (!g.boundsTree) {
    if (performance.now() > until || !g.attributes?.position) return
    computeBoundsTree.call(g, { indirect: true } as Parameters<typeof computeBoundsTree>[0])
  }
  if (m.raycast !== acceleratedRaycast) m.raycast = acceleratedRaycast
}
/** Arah hadap permukaan tiap titik label, diambil dari normal permukaan organnya sendiri yang paling dekat.
 *  Label hanya tampil bila permukaan itu menghadap kamera, jadi label otot depan tidak muncul dari belakang. */
const facing: Record<string, (THREE.Vector3 | null)[]> = {}
/** Titik label yang dipakai saat ini (sebagian label punya titik cadangan di sisi lain organ). */
const pickAt: Record<string, number> = {}
/** Titik label pilihan bila lebih dari satu titik terlihat (dipakai untuk label tangan kiri/kanan yang terdesak ke seberang). */
const preferAt: Record<string, { ai: number; at: number }> = {}
const visAt: Record<string, number[]> = {}
const anchorsOf = (l: LabelDef) => (l.alts ? [l.at, ...l.alts] : [l.at])
/** Titik contoh pada permukaan organ tiap label (indeks verteks mesh organ itu sendiri). Titik label diambil dari contoh yang
 *  menghadap kamera dan tidak terhalang, paling dekat ke titik acuan di layar, lalu disimpan dalam koordinat lokal mesh
 *  sehingga titiknya tetap menempel pada permukaan organ di ruang 3D di semua tingkat zoom, sesudah tur, dan saat organ bergerak. */
const samples: Record<string, { m: THREE.Mesh; i: number }[]> = {}
/** Titik permukaan yang sedang dipakai tiap label: mesh dan posisi lokalnya. */
const surf: Record<string, { m: THREE.Mesh; p: THREE.Vector3 } | null> = {}
let facingReady = false
/** Jumlah mesh tubuh saat arah hadap terakhir dihitung. Bila tubuh bertambah (tahap pemuatan terakhir) atau model berganti, arah hadap dihitung ulang. */
let facingSig = -1
function buildFacing(scene: THREE.Object3D) {
  const body = scene.getObjectByName('tubuh')
  if (!body) return false
  const meshes: THREE.Mesh[] = []
  body.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry?.attributes?.normal) meshes.push(m) })
  if (meshes.length < 20) return false
  body.updateMatrixWorld(true)
  const p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3()
  for (const l of LABELS) {
    const own = meshes.filter((m) => {
      const d = md(m.material as THREE.Material)
      return l.organ ? partOf(d.organ, l.organ) || (l.organ === 'tulang-belakang' && !!d.organ?.startsWith('ruas')) : !!l.keys?.includes(d.key)
    })
    const total = own.reduce((a, m) => a + m.geometry.attributes.position.count, 0)
    const step = Math.max(1, Math.ceil(total / 500))
    const list: { m: THREE.Mesh; i: number }[] = []
    let k = 0
    for (const m of own) { const c = m.geometry.attributes.position.count; for (let i = 0; i < c; i++, k++) if (k % step === 0) list.push({ m, i }) }
    samples[l.id] = list
    facing[l.id] = anchorsOf(l).map((a) => {
      const at = new THREE.Vector3(...a)
      let best = Infinity
      let bestN: THREE.Vector3 | null = null
      let bestM: THREE.Mesh | null = null
      for (const m of meshes) {
        const d = md(m.material as THREE.Material)
        const own = l.organ ? partOf(d.organ, l.organ) || (l.organ === 'tulang-belakang' && !!d.organ?.startsWith('ruas')) : !!l.keys?.includes(d.key)
        if (!own) continue
        const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal
        nm.getNormalMatrix(m.matrixWorld)
        for (let i = 0; i < pos.count; i++) {
          p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld)
          const dd = p.distanceToSquared(at)
          if (dd < best) { best = dd; bestM = m; bestN = n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize().clone() }
        }
      }
      // rata-rata normal titik-titik yang hampir sama dekat, supaya sudut kotak (tonjolan ruas tulang) tidak memberi arah samping
      if (bestN && bestM) {
        const lim = (Math.sqrt(best) + 0.002) ** 2, sum = new THREE.Vector3()
        const pos = bestM.geometry.attributes.position, nor = bestM.geometry.attributes.normal
        nm.getNormalMatrix(bestM.matrixWorld)
        for (let i = 0; i < pos.count; i++) if (p.fromBufferAttribute(pos, i).applyMatrix4(bestM.matrixWorld).distanceToSquared(at) <= lim) sum.add(n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize())
        if (sum.lengthSq() > 1e-6) bestN = sum.normalize()
      }
      // lembaran dua sisi (diafragma): normal diarahkan keluar, menjauhi pusat organnya
      if (bestN && bestM && (bestM.material as THREE.Material).side === THREE.DoubleSide) {
        bestM.geometry.computeBoundingBox()
        const c = bestM.geometry.boundingBox!.getCenter(new THREE.Vector3()).applyMatrix4(bestM.matrixWorld)
        if (bestN.dot(at.clone().sub(c)) < 0) bestN.negate()
      }
      // titik yang jauh dari permukaan organnya tidak diberi arah hadap
      return bestN && best < 0.012 * 0.012 ? bestN : null
    })
    // organ pipih yang titik sudutnya jauh dari titik label (tulang dada): arah hadapnya ditetapkan langsung
    const fd = FACE_DIR[l.id]
    if (fd) facing[l.id] = anchorsOf(l).map(() => new THREE.Vector3(...fd).normalize())
  }
  return true
}

/** Arah hadap cadangan untuk label otot yang belum punya arah hadap dari permukaannya: arah mendatar dari sumbu tubuh ke titik. */
const faceOf = (l: LabelDef, ai: number): THREE.Vector3 | null => {
  const f = facing[l.id]?.[ai]
  if (f) return f
  if (l.layer !== 'otot') return null
  const a = anchorsOf(l)[ai] ?? l.at
  const len = Math.hypot(a[0], a[2])
  return len > 0.035 ? new THREE.Vector3(a[0] / len, 0, a[2] / len) : null
}

const ownOf = (l: LabelDef, obj: THREE.Object3D) => {
  const d = md((obj as THREE.Mesh).material as THREE.Material)
  return l.organ ? partOf(d.organ, l.organ) || partOf(l.organ, d.organ) || (l.organ === 'tulang-belakang' && !!d.organ?.startsWith('ruas')) : !!l.keys?.includes(d.key)
}
const _t = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3()
/** Mencari titik permukaan organ yang terlihat paling dekat ke titik acuan di layar. Hasilnya titik pada mesh organ itu sendiri
 *  (koordinat lokal mesh), atau null bila tidak ada bagian organ di dekatnya yang menghadap kamera tanpa terhalang. */
function findSurface(l: LabelDef, ref: THREE.Vector3, cam: THREE.Camera, camPos: THREE.Vector3, W: number, H: number, occ: THREE.Object3D[], tries: number) {
  const list = samples[l.id]
  if (!list?.length) return undefined
  _t.copy(ref).project(cam)
  const rx = _t.x * W / 2, ry = _t.y * H / 2
  const cand: { m: THREE.Mesh; p: THREE.Vector3; sx: number; sy: number; d: number }[] = []
  let lastM: THREE.Mesh | null = null
  for (const sm of list) {
    const m = sm.m
    const mat = m.material as THREE.Material
    if (!m.visible || !mat.visible || md(mat).cur < 0.05) continue
    if (m !== lastM) { _nm.getNormalMatrix(m.matrixWorld); lastM = m }
    const p = new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.position, sm.i).applyMatrix4(m.matrixWorld)
    _n.fromBufferAttribute(m.geometry.attributes.normal, sm.i).applyMatrix3(_nm).normalize()
    _t.copy(camPos).sub(p).normalize()
    let dot = _n.dot(_t)
    if (mat.side === THREE.DoubleSide) dot = Math.abs(dot)
    if (dot < 0.12) continue
    _t.copy(p).project(cam)
    if (Math.abs(_t.x) > 0.97 || Math.abs(_t.y) > 0.97 || _t.z > 1) continue
    const sx = _t.x * W / 2, sy = _t.y * H / 2
    cand.push({ m, p, sx, sy, d: Math.hypot(sx - rx, sy - ry) + p.distanceTo(ref) * 400 })
  }
  cand.sort((a, b) => a.d - b.d)
  // titik sebelumnya dipertahankan selama masih terlihat dan tidak jauh lebih buruk, supaya titik tidak melompat-lompat saat kamera berputar
  const prev = surf[l.id]
  if (prev && cand.length && prev.m.visible) {
    const p = prev.p.clone().applyMatrix4(prev.m.matrixWorld)
    _t.copy(p).project(cam)
    const d = Math.hypot(_t.x * W / 2 - rx, _t.y * H / 2 - ry) + p.distanceTo(ref) * 400
    // ciri wajah kecil (hidung, lidah, mata) hanya mempertahankan titik lama bila hampir sama baiknya: titik hidung yang terbawa dari saat
    // kamera masih bergerak (misalnya dari tubuh yang diperbesar ke Indra) dulu tertahan di pangkal hidung dan labelnya tidak kebagian tempat
    if (Math.abs(_t.x) <= 0.97 && Math.abs(_t.y) <= 0.97 && d <= cand[0].d + (ref.y > 1.55 ? 3 : 14)) {
      const dir = p.clone().sub(camPos)
      const len = dir.length()
      ray.set(camPos, dir.normalize())
      ray.far = len + 0.01
      const h = ray.intersectObjects(occ, false)[0]
      if (((h && ownOf(l, h.object) && h.distance > len - 0.004) || (!h && !occ.includes(prev.m))) && interior(l, p, cam, W, H, interiorPool(l, occ)) >= 3) return prev
    }
  }
  const tested: { sx: number; sy: number }[] = []
  // titik pertama yang terlihat dipakai sebagai cadangan; yang dicari adalah titik di bagian dalam siluet organ di layar,
  // supaya titik tidak jatuh di tepi organ dan tampak menempel di organ tetangga (misalnya Vena porta di vena kava)
  let edge: { m: THREE.Mesh; p: THREE.Vector3 } | null = null
  let edgeScore = -1
  const pool = interiorPool(l, occ)
  for (const c of cand) {
    if (tested.length >= tries * 2) break
    if (tested.some((t) => (t.sx - c.sx) ** 2 + (t.sy - c.sy) ** 2 < 49)) continue
    tested.push(c)
    const dir = c.p.clone().sub(camPos)
    const len = dir.length()
    ray.set(camPos, dir.normalize())
    ray.far = len + 0.01
    const h = ray.intersectObjects(occ, false)[0]
    let hitP: { m: THREE.Mesh; p: THREE.Vector3 } | null = null
    if (h && ownOf(l, h.object)) hitP = { m: h.object as THREE.Mesh, p: (h.object as THREE.Mesh).worldToLocal(h.point.clone()) }
    else if (!h || h.distance > len - 0.004) hitP = { m: c.m, p: c.m.worldToLocal(c.p.clone()) }
    if (!hitP) continue
    const n3 = interior(l, c.p, cam, W, H, pool, 3)
    if (n3 >= 3) return hitP
    // organ tipis (pembuluh, saraf) lebih sempit dari 6 piksel: titik dipilih yang paling di tengah tabungnya
    const score = interior(l, c.p, cam, W, H, pool, 1.5) * 10 + n3
    if (!edge || score > edgeScore) { edge = hitP; edgeScore = score }
    if (tested.length >= tries && edge) break
  }
  return edge
}

/** Mesh yang diuji sinar untuk memeriksa bagian dalam siluet: penghalang ditambah mesh organ itu sendiri (yang tipis sekalipun). */
function interiorPool(l: LabelDef, occ: THREE.Object3D[]) {
  const own = new Set<THREE.Object3D>()
  for (const sm of samples[l.id] ?? []) if (sm.m.visible && (sm.m.material as THREE.Material).visible && md(sm.m.material as THREE.Material).cur >= 0.05) own.add(sm.m)
  for (const o of occ) own.delete(o)
  return [...occ, ...own]
}
const _rc = new THREE.Raycaster()
const _nd = new THREE.Vector2()
/** Berapa dari empat titik layar di sekitar p (R piksel ke atas, bawah, kiri, kanan) yang juga mengenai organ itu sendiri lebih dulu. */
function interior(l: LabelDef, p: THREE.Vector3, cam: THREE.Camera, W: number, H: number, pool: THREE.Object3D[], R = 3) {
  _t.copy(p).project(cam)
  let own = 0
  for (const [dx, dy] of [[R, 0], [-R, 0], [0, R], [0, -R]]) {
    _nd.set(_t.x + (dx * 2) / W, _t.y + (dy * 2) / H)
    _rc.setFromCamera(_nd, cam)
    const h = _rc.intersectObjects(pool, false)[0]
    if (h && ownOf(l, h.object)) own++
  }
  return own
}

// label disembunyikan seketika, tanpa memudar: label yang memudar tidak lagi digeser mengikuti kamera, sehingga selama
// kamera bergerak (zoom keluar, ganti sistem) garisnya sempat menunjuk tempat lama, misalnya Hidung ke leher
const hideEl = (el: HTMLDivElement | null | undefined) => { if (el && el.dataset.shown !== '0') { el.style.transition = 'none'; el.style.opacity = '0'; el.style.pointerEvents = 'none'; el.dataset.shown = '0' } }

export function LabelTracker() {
  const camera = useThree((s) => s.camera)
  const scene = useThree((s) => s.scene)
  const size = useThree((s) => s.size)
  const v = useRef(new THREE.Vector3())
  const camPos = useRef(new THREE.Vector3())
  useEffect(() => () => { for (const id in labelEls) hideEl(labelEls[id]) }, [])
  // halaman uji otomatis (?periksa) bisa membaca adegan, kamera, dan posisi label
  useEffect(() => { if (new URLSearchParams(location.search).has('periksa')) (window as unknown as { __periksa: unknown }).__periksa = { scene, camera, useStore, lstate, surf, labelEls, THREE, occluded, ORGAN_MAP, SYSTEM_MAP } }, [scene, camera])

  useFrame(() => {
    const s = useStore.getState()
    const now = performance.now()
    // label baru boleh tampil setelah model selesai dimuat
    if (!s.labels || !s.ready) { for (const l of LABELS) hideEl(labelEls[l.id]); return }
    // mode cadangan tanpa WebGL menggambar ulang hanya setelah kamera diam sebentar; selama gambar masih gambar lama,
    // label disembunyikan supaya garisnya tidak menunjuk organ yang salah (misalnya Hidung ke leher sesudah zoom keluar)
    const soft = (window as unknown as { __soft?: { isStale: (c: THREE.Camera) => boolean } }).__soft
    if (s.softMode && soft && soft.isStale(camera)) { for (const l of LABELS) { const st = lstate[l.id]; if (st) { st.shown = false; st.okFrames = 0 } hideEl(labelEls[l.id]) } return }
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
      if (d.organ) {
        // organ induk (misalnya otak) memakai keadaan bagian-bagiannya
        for (const id of [d.organ, ORGAN_MAP[d.organ]?.induk]) if (id) { opOf[id] = Math.max(opOf[id] ?? 0, m.visible ? d.cur : 0); pickOf[id] = (pickOf[id] ?? false) || d.pickable }
      }
      if (!s.xray && d.cur > 0.9) {
        if (d.layer === 'kulit') outer = Math.max(outer, 2)
        else if (d.layer === 'otot' && d.part === 'otot') outer = Math.max(outer, 1)
      }
    }
    const skullCovers = (opOf['tengkorak'] ?? 0) > 0.9 && !s.xray
    const sys = s.system ? SYSTEM_MAP[s.system] : null
    // pada tur, sistem pemberhentian itu didahulukan labelnya
    const tourSys = s.tour.active ? TOUR[s.tour.step]?.sistem ?? (TOUR[s.tour.step]?.labelHanya ? 'hanya' : undefined) : focusSystem(s)
    const prio = sys ?? (tourSys ? SYSTEM_MAP[tourSys as keyof typeof SYSTEM_MAP] ?? null : null)
    const camDist = camPos.current.distanceTo(new THREE.Vector3(0, 0.92, 0))
    const near = Math.min(camDist, 3)

    // Label hanya tampil bila titiknya benar-benar terlihat: sinar dari kamera ke titik itu harus pertama kali
    // mengenai organ itu sendiri. Dengan begitu label otot depan hilang saat tubuh dilihat dari belakang, dan label
    // organ dalam tidak menembus tengkorak, rusuk, atau paru-paru. Dicek beberapa kali per detik.
    if (now - occAt > 200) {
      occAt = now
      const body = scene.getObjectByName('tubuh')
      // arah hadap dihitung ulang setiap kali susunan mesh tubuh berubah. Dulu hanya sekali; bila saat itu tahap terakhir
      // (misalnya otot) belum terpasang, label otot depan kehilangan arah hadap dan tampil dari punggung.
      let sig = 0
      body?.traverse((o) => { if ((o as THREE.Mesh).isMesh) sig++ })
      if (s.ready && (!facingReady || sig !== facingSig)) { facingReady = buildFacing(scene); if (facingReady) facingSig = sig }
      const meshes: THREE.Object3D[] = []
      const until = now + 400
      body?.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
        if (!(o as THREE.Mesh).isMesh || !m || !m.visible) return
        const d = md(m)
        if (d.cur * d.alphaMul < 0.6 || THIN.has(d.organ ?? d.part ?? '')) return
        ensureBVH(o as THREE.Mesh, until)
        meshes.push(o)
      })
      for (const l of LABELS) {
        if (l.organ ? (opOf[l.organ] ?? 0) < 0.05 : false) { occluded[l.id] = true; continue }
        const list = anchorsOf(l)
        const vis: number[] = []
        // label dengan titik pilihan memeriksa semua titiknya; label lain berhenti di titik pertama yang terlihat
        const all = !!preferAt[l.id]
        for (let ai = 0; ai < list.length && (all || vis.length === 0); ai++) {
          const target = new THREE.Vector3(...list[ai])
          const fn = faceOf(l, ai)
          if (fn && fn.dot(camPos.current.clone().sub(target).normalize()) < (FACE_MIN[l.id] ?? -0.12)) continue
          const dir = target.clone().sub(camPos.current)
          const len = dir.length()
          ray.set(camPos.current, dir.normalize())
          ray.far = len + 0.03
          const hit = ray.intersectObjects(meshes, false)[0]
          if (!hit) { vis.push(ai); continue }
          const d = md((hit.object as THREE.Mesh).material as THREE.Material)
          const own = l.organ ? partOf(d.organ, l.organ) || partOf(l.organ, d.organ) || (l.organ === 'tulang-belakang' && !!d.organ?.startsWith('ruas')) : !!l.keys?.includes(d.key)
          if (hit.distance > len - 0.004 || (own && hit.distance > len - 0.02)) vis.push(ai)
        }
        const pref = preferAt[l.id]?.ai
        const chosen = pref !== undefined && vis.includes(pref) ? pref : (vis[0] ?? -1)
        visAt[l.id] = vis
        occluded[l.id] = chosen < 0
        if (chosen >= 0) pickAt[l.id] = chosen
        // titik label dipindahkan ke permukaan organ yang benar-benar terlihat, paling dekat ke titik acuannya
        const focusL = !!l.organ && s.selected === l.organ
        const rank = l.layer === 'kulit' ? 2 : l.layer === 'otot' ? 1 : 0
        const skip = !focusL && ((l.organ ? (opOf[l.organ] ?? 0) < 0.4 : false) || (rank < outer && l.organ !== 'mata') || (!!tourSys && (l.organ ? !inTourSys(l.organ, tourSys) : l.sys !== tourSys)))
        if (skip) { surf[l.id] = null; continue }
        const ref = new THREE.Vector3(...(list[chosen >= 0 ? chosen : (pickAt[l.id] ?? 0)] ?? l.at))
        const found = findSurface(l, ref, camera, camPos.current, size.width, size.height, meshes, focusL ? 14 : 7)
        if (found === undefined) { surf[l.id] = null; continue }
        surf[l.id] = found
        occluded[l.id] = !found
      }
    }

    // titik tengah tubuh di layar, untuk menentukan sisi kiri atau kanan label
    const halfW = (y: number) => (y > 1.55 ? 0.1 : y > 0.85 ? 0.19 : 0.15)
    const focusDef = s.selected ? LABELS.find((x) => x.organ === s.selected) : undefined
    const focusAt = focusDef ? (anchorsOf(focusDef)[pickAt[focusDef.id] ?? 0] ?? focusDef.at) : null
    const focusSys = s.selected ? ORGAN_MAP[s.selected]?.systems ?? null : null
    const cands: { l: LabelDef; x: number; y: number; bx: number; ex: number; hx: number; pri: number; alpha: number; ax: number; wy: number }[] = []
    for (const l of LABELS) {
      const st = (lstate[l.id] ??= { shown: false, okFrames: 0, cand: -1, w: 0, h: 0, measuredAt: 0 })
      const focus = !!l.organ && s.selected === l.organ
      const ai = pickAt[l.id] ?? 0
      const sf = surf[l.id]
      const AT = sf ? (sf.p.clone().applyMatrix4(sf.m.matrixWorld).toArray() as [number, number, number]) : (anchorsOf(l)[ai] ?? l.at)
      let ok: boolean
      if (l.organ) {
        ok = (opOf[l.organ] ?? 0) > 0.4 && pickOf[l.organ] !== false
        const sx = ORGAN_MAP[l.organ]?.sex
        if (sx && sx !== s.sex) ok = false
        const rank = l.layer === 'kulit' ? 2 : l.layer === 'otot' ? 1 : 0
        if (l.organ === 'mata') { if (outer >= 2 && (opOf['mata'] ?? 0) < 0.4) ok = false }
        else if (rank < outer) ok = false
        if (l.organ === 'otak' && skullCovers) ok = false
        // tulang ibu jari hanya diberi label bila tangan atau ibu jari sendiri sedang dipilih, supaya tidak berdesakan dengan label tulang tangan
        if (l.organ === 'ibu-jari' && !(s.selected && partOf('ibu-jari', s.selected))) ok = false
      } else {
        ok = Math.max(...(l.keys ?? []).map((k) => opKey[k] ?? 0)) > 0.4 && outer === 0
        if (l.only && s.system !== l.only) ok = false
        if (sys && l.sys !== s.system && !(l.id === 'x-adrenal' && s.system === 'kemih')) ok = false
      }
      if (occluded[l.id]) ok = false
      // pada tur, hanya label dari sistem pemberhentian itu yang ditampilkan, supaya label cocok dengan teksnya
      // pemberhentian tur hanya memberi label sistem yang sedang dibahas: organ harus milik sistem itu dan tercantum di daftarnya
      // (atau sistem utamanya), supaya misalnya Bilik kanan tidak ikut muncul di pemberhentian Pernapasan
      if (tourSys && (l.organ ? s.selected !== l.organ && !inTourSys(l.organ, tourSys) : l.sys !== tourSys)) ok = false
      // arah hadap organ tetap menentukan untuk otot, tulang, dan kulit (bagian depan dan belakang adalah benda berbeda);
      // organ dalam, pembuluh, dan saraf cukup memakai titik permukaan yang terlihat
      const fn = sf && l.layer !== 'otot' && l.layer !== 'tulang' && l.layer !== 'kulit' && !(l.id in FACE_DIR) && !(l.id in FACE_MIN) ? null : faceOf(l, ai)
      if (fn && fn.dot(camPos.current.clone().sub(new THREE.Vector3(...AT)).normalize()) < (FACE_MIN[l.id] ?? -0.12)) ok = false
      // sisi tubuh yang membelakangi kamera: labelnya tidak ditampilkan
      v.current.set(...AT)
      const dist = v.current.distanceTo(camPos.current)
      v.current.project(camera)
      if (v.current.z > 1 || v.current.z < -1) ok = false
      const x = (v.current.x * 0.5 + 0.5) * size.width + ox
      const y = (-v.current.y * 0.5 + 0.5) * size.height + oy
      // titik di luar bingkai (misalnya organ di bawah tepi layar saat kepala diperbesar) tidak diberi label terpotong
      const inFrame = x >= ox + 10 && x <= ox + size.width - 10 && y >= oy + 10 && y <= oy + size.height - 10 && !blockers.boxes.some((p) => x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1)
      if (!inFrame) ok = false
      // di kepala, garis tengah diambil setinggi dan sedalam titiknya (garis tengah wajah), supaya label Mata atau Hidung
      // diletakkan di sisi wajah yang sama dengan titiknya walau kepala terlihat agak menyamping
      v.current.set(0, AT[1], AT[1] > 1.55 ? AT[2] : 0).project(camera)
      const bx = (v.current.x * 0.5 + 0.5) * size.width + ox
      // tepi tubuh di layar pada ketinggian titik ini, supaya label bisa diletakkan di luar tubuh
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
      v.current.set(right.x * halfW(AT[1]), AT[1], right.z * halfW(AT[1])).project(camera)
      const ex = Math.abs((v.current.x * 0.5 + 0.5) * size.width + ox - bx)
      // pusat kepala (bukan garis tengah wajah): untuk titik yang tepat di garis tengah wajah, seperti Hidung atau Lidah,
      // label diletakkan di sisi tempat wajah menghadap, supaya garisnya tidak melintasi wajah ke seberang
      v.current.set(0, AT[1], 0).project(camera)
      const hx = (v.current.x * 0.5 + 0.5) * size.width + ox
      const fade = THREE.MathUtils.clamp(1 - (dist - near * 0.9) / (near * 0.9), 0.45, 1)
      if (focus) ok = inFrame && (opOf[l.organ!] ?? 0) > 0.05 && Math.abs(v.current.z) <= 1 && !occluded[l.id] && !(fn && fn.dot(camPos.current.clone().sub(new THREE.Vector3(...AT)).normalize()) < (FACE_MIN[l.id] ?? -0.12))
      if (!ok) { st.okFrames = 0; continue }
      const child = !!l.organ && !!ORGAN_MAP[l.organ]?.induk
      // saat sebuah organ dipilih (pencarian atau tur), label yang sesistem dan dekat dengannya didahulukan, label jauh di kepala atau kaki mengalah
      const near3 = focusAt ? Math.hypot(AT[0] - focusAt[0], AT[1] - focusAt[1], AT[2] - focusAt[2]) : 0
      const kin = !!focusSys && !!l.organ && !!ORGAN_MAP[l.organ]?.systems.some((x) => focusSys.includes(x))
      // organ kecil yang berdesakan dengan tetangganya didahulukan di sistem atau tur yang memuatnya: vena porta (dekat aorta, juga saat
      // zoom keluar), uterus dan vagina (dekat serviks dan vulva), supaya organ utamanya yang mendapat label
      const pri = (focusDef?.organ && l.organ ? NEIGHBOR_BONUS[focusDef.organ]?.[l.organ] ?? 0 : 0) + (prio && l.organ && prio.organ.includes(l.organ) ? LABEL_BONUS[l.organ] ?? 0 : 0) + (kin ? 150 : 0) - near3 * 150 + (focus ? 1000 : 0) + (l.organ && s.hovered === l.organ ? 500 : 0) + (prio && l.organ && prio.organ.includes(l.organ) ? 200 : 0) + (l.wajib ? 20 : 0) + (l.organ ? 0 : -5) + (child && !(s.selected && partOf(l.organ, s.selected)) ? -60 : 0) - dist * 10
      cands.push({ l, x, y, bx, ex, hx, pri, alpha: focus ? 1 : fade, ax: AT[0], wy: AT[1] })
    }
    cands.sort((a, b) => b.pri - a.pri)
    // jumlah label dibatasi supaya model tidak tertutup tulisan
    v.current.set(0, 1.75, 0).project(camera)
    const topY = v.current.y
    v.current.set(0, 0.0, 0).project(camera)
    const bodyPx = Math.abs(topY - v.current.y) * 0.5 * size.height
    // di tampilan sistem, organ sistem itu mendapat cukup tempat label walau tubuh tampak kecil (misalnya Usus besar di Pencernaan)
    const cap = Math.max(4, Math.min(W < 480 ? 5 : W < 760 ? 6 : 10, Math.round(bodyPx / 64)), sys ? Math.min(W < 480 ? 5 : W < 760 ? 6 : 8, sys.organ.length) : 0)
    if (headRelayout) { headRelayout = false; for (const c of cands) if (c.wy > 1.5) lstate[c.l.id].cand = -1 }
    const placed: Box[] = []
    const dots: { x: number; y: number }[] = cands.slice(0, cap + 8).map((c) => ({ x: c.x, y: c.y }))
    // tangan tergantung setinggi panggul: garis penunjuk organ batang tubuh tidak boleh melintasi tangan,
    // supaya misalnya garis Kandung kemih tidak tampak menunjuk pergelangan tangan
    const handPts: { x: number; y: number }[] = []
    const ch = Math.hypot(camPos.current.x, camPos.current.z - 0.0) || 1
    // dari samping tangan menutupi tubuh, jadi aturan ini hanya untuk pandangan depan atau belakang
    if (Math.abs(camPos.current.x) / ch < 0.6) for (const sx of [1, -1]) for (let k = 0; k <= 6; k++) {
      const t = k / 6
      v.current.set(sx * (0.29 + 0.06 * t), 0.93 - 0.18 * t, 0.025).project(camera)
      if (Math.abs(v.current.z) <= 1) handPts.push({ x: (v.current.x * 0.5 + 0.5) * size.width + ox, y: (-v.current.y * 0.5 + 0.5) * size.height + oy })
    }
    // kedua mata sebagai rintangan: garis dan kotak label kepala lain (Hidung, Telinga, Hipofisis, Lidah) tidak boleh
    // melintasi atau menutupi mata, supaya garis tidak menyeberang wajah dan label Hidung tidak menimpa mata
    // jari-jari kepala di layar, untuk aturan garis label kepala
    v.current.set(0, 1.645, 0).project(camera)
    const hy0 = v.current.y
    v.current.set(0, 1.745, 0).project(camera)
    const headR = Math.abs(v.current.y - hy0) * 0.5 * size.height
    // bagian wajah yang tidak boleh dilintasi garis label kepala: kedua mata, ujung hidung, mulut, dan kedua telinga
    const eyePts: { x: number; y: number; r: number; id: string }[] = []
    const FACE_PTS: [string, [number, number, number], number][] = [
      ['mata', [0.0295, 1.638, 0.074], 0.011], ['mata', [-0.0295, 1.638, 0.074], 0.011],
      ['hidung', [0, 1.62, 0.099], 0.01], ['lidah', [0, 1.592, 0.072], 0.011],
      ['telinga', [0.0795, 1.642, -0.007], 0.012], ['telinga', [-0.0795, 1.642, -0.007], 0.012],
    ]
    // dari samping, mata dan telinga di sisi seberang tertutup kepala; titiknya di layar hampir berimpit dengan mata sisi dekat,
    // jadi tidak dihitung sebagai rintangan (dulu label Mata di tur 13 tidak pernah mendapat tempat karena mata seberang)
    const sideView = Math.abs(camPos.current.x) > 0.6 * Math.hypot(camPos.current.x, camPos.current.z)
    for (const [id, at, rr] of FACE_PTS) {
      if ((opOf[id] ?? 0) <= 0.3) continue
      if (sideView && at[0] * camPos.current.x < 0) continue
      v.current.set(...at)
      const d = v.current.distanceTo(camPos.current)
      v.current.project(camera)
      if (Math.abs(v.current.z) <= 1) eyePts.push({ id, x: (v.current.x * 0.5 + 0.5) * size.width + ox, y: (-v.current.y * 0.5 + 0.5) * size.height + oy, r: Math.max(6, (rr / d) * size.height * (id === 'mata' ? 2.1 : 1.6)) })
    }
    const segNear = (x1: number, y1: number, x2: number, y2: number, p: { x: number; y: number }) => {
      const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy
      const t = L2 ? Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / L2)) : 0
      return Math.hypot(x1 + t * dx - p.x, y1 + t * dy - p.y)
    }
    const shownNow = new Set<string>()
    type Final = { c: (typeof cands)[number]; el: HTMLDivElement; box: Box; w: number; h: number }
    const finals: Final[] = []
    // garis penunjuk yang saling bersilangan ditukar posisinya, supaya tiap label jelas menunjuk titiknya
    const seg = (f: Final) => {
      const qx = Math.min(Math.max(f.c.x, f.box.x0), f.box.x1), qy = Math.min(Math.max(f.c.y, f.box.y0), f.box.y1)
      return [f.c.x, f.c.y, qx, qy] as const
    }
    const cross = (a: readonly number[], b: readonly number[]) => {
      const d = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1)
      const d1 = d(a[0], a[1], a[2], a[3], b[0], b[1]), d2 = d(a[0], a[1], a[2], a[3], b[2], b[3])
      const d3 = d(b[0], b[1], b[2], b[3], a[0], a[1]), d4 = d(b[0], b[1], b[2], b[3], a[2], a[3])
      return d1 * d2 < 0 && d3 * d4 < 0
    }
    for (const c of cands) {
      if (shownNow.size >= cap) break
      const el = labelEls[c.l.id]
      const st = lstate[c.l.id]
      if (!el) continue
      // titik yang terlalu dekat dengan titik label lain yang sudah tampil tidak diberi label, supaya tidak berdesakan
      if (finals.some((f) => Math.hypot(f.c.x - c.x, f.c.y - c.y) < 22)) { st.okFrames = 0; continue }
      // titik yang sudah tertutup kotak label lain juga dilewati
      if (finals.some((f) => c.x > f.box.x0 - 4 && c.x < f.box.x1 + 4 && c.y > f.box.y0 - 4 && c.y < f.box.y1 + 4)) { st.okFrames = 0; continue }
      if (!st.w || now - st.measuredAt > 1000) { st.w = el.offsetWidth || 90; st.h = el.offsetHeight || 28; st.measuredAt = now }
      const w = st.w, h = st.h
      const side = Math.abs(c.x - c.bx) >= 6 ? Math.sign(c.x - c.bx) : c.wy > 1.5 && Math.abs(c.x - c.hx) >= 4 ? Math.sign(c.x - c.hx) : (c.ax >= 0 ? 1 : -1) * (camPos.current.z >= 0 ? -1 : 1)
      // calon posisi: ke samping luar tubuh dulu, makin jauh, lalu ke atas dan ke bawah
      const opts: [number, number][] = []
      const out = Math.max(16, c.ex - Math.abs(c.x - c.bx) + 14)
      for (const g of [out, out + 45, out + 95, out + 150]) for (const dy of [0, -(h + 6), h + 6, -2 * (h + 6), 2 * (h + 6)]) opts.push([side * (w / 2 + g), dy])
      const outB = Math.max(16, c.ex + Math.abs(c.x - c.bx) + 14)
      for (const g of [outB, outB + 45]) for (const dy of [0, -(h + 6), h + 6]) opts.push([-side * (w / 2 + g), dy])
      for (const g of [16, 50]) opts.push([side * (w / 2 + g), 0])
      opts.push([0, -(h / 2 + 16)], [0, h / 2 + 16])
      // organ perut dan panggul yang dekat garis tengah (hati, lambung, usus, uterus, vagina, kolon sigmoid, vena porta): label diletakkan
      // dekat di sisi terdekat organnya dengan garis pendek mendatar, bukan di luar tubuh dengan garis panjang yang melintasi perut
      const belly = (c.pri < 900 || s.tour.active) && c.wy > 0.75 && c.wy < 1.17 && Math.abs(c.x - c.bx) < 0.6 * c.ex
      const nearIdx: number[] = []
      if (belly) {
        for (const g of [12, 40, 70]) for (const dy of [0, -(h * 0.5 + 4), h * 0.5 + 4]) { nearIdx.push(opts.length); opts.push([side * (w / 2 + g), dy]) }
        // tepat di atas atau di bawah organ, garisnya tegak dan pendek
        for (const dy of [h / 2 + 18, -(h / 2 + 18), h / 2 + 40, -(h / 2 + 40)]) { nearIdx.push(opts.length); opts.push([0, dy]) }
        for (const g of [12, 40]) for (const dy of [0, -(h * 0.5 + 4), h * 0.5 + 4]) { nearIdx.push(opts.length); opts.push([-side * (w / 2 + g), dy]) }
      }
      // kepala yang tampak besar (tur Indra, tampilan Indra): label diletakkan dekat titiknya, tepat di samping, di atas, atau di bawahnya,
      // dengan garis pendek; letak di luar kepala dengan garis panjang yang melintasi wajah baru dicoba bila tidak ada tempat di dekatnya
      const headNear: number[] = []
      if (!belly && c.wy > 1.5 && headR > 70) {
        for (const g of [14, 34, 58]) for (const dy of [0, -(h * 0.5 + 4), h * 0.5 + 4]) { headNear.push(opts.length); opts.push([side * (w / 2 + g), dy]) }
        // di atas didahulukan dari di bawah: label Mata di bawah mata jatuh di pipi samping hidung dan bisa merebut tempat label Hidung
        for (const dy of [-(h / 2 + 14), h / 2 + 14, -(h / 2 + 32), h / 2 + 32]) { headNear.push(opts.length); opts.push([0, dy]) }
        for (const g of [14, 34]) for (const dy of [-(h * 0.5 + 4), h * 0.5 + 4, 0]) { headNear.push(opts.length); opts.push([-side * (w / 2 + g), dy]) }
      }
      let chosen = -1
      let box: Box | null = null
      // ciri di garis tengah wajah (hidung, lidah): coba dulu tepat di bawah atau di atasnya, lalu dekat di sisinya
      const headMid = c.wy > 1.5 && headR > 0 && Math.abs(c.x - c.hx) < 0.25 * headR
      const midOrder = headMid ? [opts.length - 1 - nearIdx.length - headNear.length, opts.length - 2 - nearIdx.length - headNear.length, 26, 27] : []
      const rest = opts.map((_, i) => i).filter((i) => !midOrder.includes(i) && !headNear.includes(i))
      const base = belly ? nearIdx : [...midOrder, ...headNear, ...rest]
      // letak sebelumnya didahulukan supaya label tidak melompat, kecuali label kepala yang tadinya terpaksa jauh: setiap saat ia
      // mencoba lagi letak dekat titiknya lebih dulu
      const sticky = st.cand >= 0 && base.includes(st.cand) && (!headNear.length || headNear.includes(st.cand) || midOrder.includes(st.cand))
      const order = sticky ? [st.cand, ...base.filter((i) => i !== st.cand)] : base
      // dua putaran: putaran pertama menolak letak yang garis penunjuknya memotong garis label lain atau melewati titik label lain;
      // bila tidak ada yang lolos, putaran kedua mengizinkannya (garis yang bersilang masih ditukar di bawah)
      for (const strict of [true, false]) {
      if (chosen >= 0) break
      for (const i of order) {
        const [dx, dy] = opts[i]
        const cx = c.x + dx, cy = c.y + dy
        const b = { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 }
        if (b.x0 < 4 || b.y0 < 4 || b.x1 > W - 4 || b.y1 > H - 4) continue
        if (placed.some((p) => hit(p, b, 4))) continue
        // kotak tidak boleh menempel atau menutupi titiknya sendiri, supaya garis dan titik selalu terlihat
        if (c.x > b.x0 - 10 && c.x < b.x1 + 10 && c.y > b.y0 - 10 && c.y < b.y1 + 10) continue
        if (blockers.boxes.some((p) => hit(p, b))) continue
        // label tidak boleh menutupi titik label lain
        // (label perut di dekat organnya hanya menghindari titik label yang sudah tampil; label berikutnya yang titiknya tertutup mengalah)
        if ((belly && c.pri < 900 ? finals.map((f) => ({ x: f.c.x, y: f.c.y })) : dots).some((d) => !(d.x === c.x && d.y === c.y) && d.x > b.x0 - 4 && d.x < b.x1 + 4 && d.y > b.y0 - 4 && d.y < b.y1 + 4)) continue
        // titik penunjuk juga tidak boleh tertutup panel
        if (blockers.boxes.some((p) => c.x > p.x0 && c.x < p.x1 && c.y > p.y0 && c.y < p.y1)) continue
        if (Math.abs(c.ax) < 0.24 && handPts.length) {
          const qx = Math.min(Math.max(c.x, b.x0), b.x1), qy = Math.min(Math.max(c.y, b.y0), b.y1)
          if (handPts.some((p) => segNear(c.x, c.y, qx, qy, p) < 14 || (p.x > b.x0 - 6 && p.x < b.x1 + 6 && p.y > b.y0 - 6 && p.y < b.y1 + 6))) continue
        }
        // di kepala, label tidak diletakkan di seberang wajah, supaya garisnya tidak melintasi mata, hidung, atau telinga
        // yang lain; bila tidak ada tempat di sisinya, label itu tidak ditampilkan pada sudut pandang ini
        if (c.wy > 1.55 && i >= 20 && i < 26 && c.pri < 900) continue
        // label kepala: garis keluar mendatar ke sisi wajah tempat titiknya berada, tidak turun atau naik menyilang pipi dan dagu
        if (c.wy > 1.5 && headR > 0 && (strict || c.pri < 900)) {
          const bcy = (b.y0 + b.y1) / 2, bcx = (b.x0 + b.x1) / 2
          if (Math.abs(bcy - c.y) > Math.max(14, 0.45 * headR) && !(Math.abs(bcx - c.x) < 4)) continue
          // garis label kepala pendek: paling jauh sekitar dua kali jari-jari kepala di layar
          { const qx = Math.min(Math.max(c.x, b.x0), b.x1), qy = Math.min(Math.max(c.y, b.y0), b.y1); if (Math.hypot(qx - c.x, qy - c.y) > Math.max(70, 2.2 * headR)) continue }
          // (letak tepat di atas atau di bawah titik, garisnya tegak dan pendek, tidak menyeberang wajah, jadi diizinkan)
          if (Math.abs(c.x - c.hx) > 0.3 * headR && Math.abs(bcx - c.x) >= 4 && Math.sign(bcx - c.x) !== Math.sign(c.x - c.hx)) continue
        }
        if (c.wy > 1.5 && eyePts.length && (strict || c.pri < 900)) {
          const qx = Math.min(Math.max(c.x, b.x0), b.x1), qy = Math.min(Math.max(c.y, b.y0), b.y1)
          // bagian wajah milik label itu sendiri tidak dihitung (untuk Mata hanya mata yang ditunjuk; mata satunya tetap penghalang)
          const mine = (p: { x: number; y: number; r: number; id: string }) => Math.hypot(p.x - c.x, p.y - c.y) <= p.r * 1.2 || (p.id === c.l.organ && p.id !== 'mata')
          if (eyePts.some((p) => !mine(p) && (segNear(c.x, c.y, qx, qy, p) < p.r || (p.x > b.x0 - p.r && p.x < b.x1 + p.r && p.y > b.y0 - p.r && p.y < b.y1 + p.r)))) continue
        }
        // label diletakkan di sisi organnya: titik yang jelas di satu sisi tubuh tidak diberi kotak di seberang (garisnya akan melintang
        // badan), dan garis penunjuk tidak boleh lebih panjang dari sepertiga lebar layar. Bila tidak ada tempat, label itu mengalah.
        if (c.pri < 900) {
          if (i >= 20 && i < 26 && Math.abs(c.x - c.bx) > Math.max(14, 0.3 * c.ex)) continue
          const qx = Math.min(Math.max(c.x, b.x0), b.x1), qy = Math.min(Math.max(c.y, b.y0), b.y1)
          if (Math.hypot(qx - c.x, qy - c.y) > Math.max(150, size.width * 0.33)) continue
        }
        if (strict) {
          const qx = Math.min(Math.max(c.x, b.x0), b.x1), qy = Math.min(Math.max(c.y, b.y0), b.y1)
          const mine = [c.x, c.y, qx, qy] as const
          if (finals.some((f) => cross(mine, seg(f)))) continue
          if (dots.some((d) => !(d.x === c.x && d.y === c.y) && segNear(c.x, c.y, qx, qy, d) < 7)) continue
        }
        // garis yang menembus kotak label lain, atau kotak yang menutupi garis label lain, tetap ditolak di putaran kedua
        // (kecuali untuk organ yang sedang dipilih), sebab label seperti itu tampak menunjuk organ yang salah
        if (strict || c.pri < 900) {
          const qx = Math.min(Math.max(c.x, b.x0), b.x1), qy = Math.min(Math.max(c.y, b.y0), b.y1)
          // garis penunjuk tidak boleh melintasi kotak label lain
          let thru = false
          for (let k = 1; k < 12 && !thru; k++) {
            const px = c.x + ((qx - c.x) * k) / 12, py = c.y + ((qy - c.y) * k) / 12
            thru = placed.some((p) => px > p.x0 + 2 && px < p.x1 - 2 && py > p.y0 + 2 && py < p.y1 - 2)
          }
          if (thru) continue
          // kotak baru juga tidak boleh menutupi garis penunjuk label yang sudah tampil
          if (finals.some((f) => { const [ax, ay, bx2, by2] = seg(f); for (let k = 1; k < 12; k++) { const px = ax + ((bx2 - ax) * k) / 12, py = ay + ((by2 - ay) * k) / 12; if (px > b.x0 + 2 && px < b.x1 - 2 && py > b.y0 + 2 && py < b.y1 - 2) return true } return false })) continue
        }
        chosen = i; box = b; break
      }
      }
      // label yang terdesak ke seberang tubuh (garisnya melintang badan) pindah ke titik kembarannya di sisi lain bila terlihat
      const ai0 = pickAt[c.l.id] ?? 0
      // juga bila kotak label jatuh di seberang garis tengah tubuh dari titiknya (misalnya garis Mata melintasi mata yang lain),
      // asalkan titik kembarannya memang ada di sisi kotak itu
      let across = false
      if (box && MIRROR.has(c.l.id) && Math.abs(c.x - c.bx) > 4 && ((box.x0 + box.x1) / 2 - c.bx) * (c.x - c.bx) < 0) {
        const oa = anchorsOf(c.l).find((_, i) => i !== ai0)
        if (oa) { v.current.set(...oa).project(camera); const ox2 = (v.current.x * 0.5 + 0.5) * size.width + ox; across = ((box.x0 + box.x1) / 2 - c.bx) * (ox2 - c.bx) > 0 }
      }
      if ((across || ((chosen < 0 || (chosen >= 20 && chosen < 26)) && c.x > W / 2)) && MIRROR.has(c.l.id) && now - (preferAt[c.l.id]?.at ?? -1e9) > 3000) {
        const other = anchorsOf(c.l).map((_, i) => i).find((i) => i !== ai0)
        if (other !== undefined) { preferAt[c.l.id] = { ai: other, at: now }; occAt = 0 }
      }
      if (chosen < 0 || !box) {
        // label kepala yang tidak kebagian tempat karena label lain masih memegang letak lamanya (misalnya sesudah kamera bergerak dari
        // tampilan diperbesar ke Indra): pada bingkai berikutnya semua label kepala disusun ulang dari letak terbaiknya
        if (c.wy > 1.5 && headR > 70) headRelayout = true
        st.okFrames = 0; continue
      }
      st.okFrames++
      // jeda kecil sebelum muncul supaya label tidak berkedip
      const wantShow = st.shown || st.okFrames >= 6 || s.softMode
      if (!wantShow) continue
      st.shown = true
      st.cand = chosen
      placed.push(box)
      shownNow.add(c.l.id)
      finals.push({ c, el, box, w, h })
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let a = 0; a < finals.length; a++) for (let b = a + 1; b < finals.length; b++) {
        const A = finals[a], B = finals[b]
        const sa = Math.sign((A.box.x0 + A.box.x1) / 2 - A.c.x), sb = Math.sign((B.box.x0 + B.box.x1) / 2 - B.c.x)
        // tukar juga bila urutan tegak label terbalik dari urutan titiknya di kolom yang sama, walau garisnya nyaris tidak bersilang
        const inverted = (A.c.y - B.c.y) * ((A.box.y0 + A.box.y1) - (B.box.y0 + B.box.y1)) < 0 && A.box.x0 < B.box.x1 && B.box.x0 < A.box.x1
        if (sa !== sb || !(cross(seg(A), seg(B)) || inverted)) continue
        // tukar letak tegak, sisi tetap; tepi dalam label tetap sejajar
        const na: Box = sa > 0 ? { x0: B.box.x0, x1: B.box.x0 + A.w, y0: B.box.y0 + (B.h - A.h) / 2, y1: B.box.y0 + (B.h + A.h) / 2 } : { x1: B.box.x1, x0: B.box.x1 - A.w, y0: B.box.y0 + (B.h - A.h) / 2, y1: B.box.y0 + (B.h + A.h) / 2 }
        const nb: Box = sb > 0 ? { x0: A.box.x0, x1: A.box.x0 + B.w, y0: A.box.y0 + (A.h - B.h) / 2, y1: A.box.y0 + (A.h + B.h) / 2 } : { x1: A.box.x1, x0: A.box.x1 - B.w, y0: A.box.y0 + (A.h - B.h) / 2, y1: A.box.y0 + (A.h + B.h) / 2 }
        const others = finals.filter((f) => f !== A && f !== B).map((f) => f.box)
        const nearOwn = (b: Box, c: { x: number; y: number }) => c.x > b.x0 - 10 && c.x < b.x1 + 10 && c.y > b.y0 - 10 && c.y < b.y1 + 10
        if (nearOwn(na, A.c) || nearOwn(nb, B.c)) continue
        if (others.some((o) => hit(o, na, 2) || hit(o, nb, 2)) || hit(na, nb, 2) || na.x0 < 4 || nb.x0 < 4 || na.x1 > W - 4 || nb.x1 > W - 4) continue
        A.box = na; B.box = nb
      }
    }
    for (const { c, el, box, w, h } of finals) {
      el.style.transform = `translate(${Math.round(box.x0)}px, ${Math.round(box.y0)}px)`
      el.style.opacity = String(c.alpha)
      el.style.pointerEvents = 'auto'
      if (el.dataset.shown !== '1') el.style.transition = ''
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
