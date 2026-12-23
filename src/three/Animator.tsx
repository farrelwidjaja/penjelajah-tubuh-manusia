import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore, reducedMotion, BPM } from '../state/store.ts'
import { animState } from './animState.ts'
import { animGroups } from './Body.tsx'
import { ORGAN_MAP } from '../data/organs.ts'
import { TOUR } from '../data/learn.ts'
import { bloodPaths, sensePaths, LYMPH_PATHS, REFLEX, REFLEX_BACK, ESOPHAGUS, STOMACH, DUODENUM, smallIntestine, LARGE_INTESTINE } from './anatomy.ts'
import { v, type V3 } from './geo.ts'
import { md, REGISTRY } from './materials.ts'

const beat = (ph: number) => Math.exp(-(((ph - 0.08) / 0.06) ** 2)) + 0.65 * Math.exp(-(((ph - 0.32) / 0.06) ** 2))

/** Detak jantung, napas, dan gerak diafragma. */
export function Animator() {
  const holdStart = useRef(0)
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1)
    const s = useStore.getState()
    const rm = reducedMotion(s)
    // jantung: angka detak bergerak pelan menuju target supaya terasa alami
    const target = BPM[s.pace]
    animState.bpm += (target - animState.bpm) * (1 - Math.exp(-dt * 0.9))
    const idle = !rm || s.system === 'peredaran' || s.selected === 'jantung' || ORGAN_MAP[s.selected ?? '']?.induk === 'jantung' || (s.tour.active && s.tour.step === 3)
    animState.beatPhase = (animState.beatPhase + dt * (animState.bpm / 60)) % 1
    const h = idle ? beat(animState.beatPhase) : 0
    for (const g of Object.values(animGroups)) {
      if (g && g.userData.anim === 'jantung') { const sc = 1 - 0.075 * h; g.scale.set(sc, sc * 0.98 + 0.02, sc) }
    }

    // napas
    const breathOn = !rm || s.system === 'pernapasan' || s.selected === 'paru' || s.selected === 'diafragma'
    const now = performance.now() / 1000
    let b = 0
    let amp = 1
    if (s.breath === 'normal') {
      const period = 4
      const ph = ((now % period) / period)
      b = breathOn ? 0.5 - 0.5 * Math.cos(ph * Math.PI * 2) : 0
      animState.breathRate = 15
      animState.holdLeft = 0
      holdStart.current = 0
    } else if (s.breath === 'dalam') {
      // napas dalam berulang terus (6 kali per menit) sampai pengguna memilih Biasa atau Tahan napas
      const e = (now - s.breathT0) % 10
      amp = 2.2
      if (e < 4) { b = 0.5 - 0.5 * Math.cos((e / 4) * Math.PI); animState.breathStep = 0 }
      else if (e < 5) { b = 1; animState.breathStep = 1 }
      else { b = 0.5 + 0.5 * Math.cos(((e - 5) / 5) * Math.PI); animState.breathStep = 2 }
      animState.breathRate = 6
    } else {
      const e = now - s.breathT0
      amp = 1.6
      b = Math.min(1, e / 1.5)
      animState.breathRate = 0
      animState.holdLeft = Math.max(0, Math.ceil(15 - e))
      if (e > 15) useStore.setState({ breath: 'normal' })
    }
    animState.breath = b * amp
    const x = b * amp
    for (const key of ['paru-1', 'paru--1']) {
      const g = animGroups[key]
      if (g) g.scale.set(1 + 0.045 * x, 1 + 0.06 * x, 1 + 0.05 * x)
    }
    const dia = animGroups['diafragma']
    // diafragma turun saat menarik napas tetapi tetap berbentuk kubah (dulu dipipihkan sampai 22% sehingga tampak seperti cakram datar)
    if (dia) { dia.position.y = 1.155 - 0.014 * x; dia.scale.set(1, 1 - 0.06 * x, 1) }
    for (const g of Object.values(animGroups)) if (g && g.userData.anim === 'rusuk') g.scale.set(1 + 0.012 * x, 1 + 0.004 * x, 1 + 0.02 * x)
  })
  return null
}

function curveOf(pts: V3[]) {
  return new THREE.CatmullRomCurve3(pts.map(v), false, 'centripetal')
}

/** Aliran darah: butir merah keluar dari jantung, butir biru kembali ke jantung. */
export function BloodFlow() {
  const paths = useMemo(() => bloodPaths().map((p) => ({ ...p, curve: curveOf(p.pts), len: curveOf(p.pts).getLength() })), [])
  const red = useRef<THREE.InstancedMesh>(null)
  const blue = useRef<THREE.InstancedMesh>(null)
  const per = useMemo(() => paths.map((p) => Math.max(3, Math.round(p.len / 0.045))), [paths])
  const nRed = paths.reduce((a, p, i) => a + (p.kind === 'arteri' ? per[i] : 0), 0)
  const nBlue = paths.reduce((a, p, i) => a + (p.kind === 'vena' ? per[i] : 0), 0)
  const geo = useMemo(() => new THREE.SphereGeometry(0.0048, 8, 6), [])
  const mRed = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff5a4f', transparent: true }), [])
  const mBlue = useMemo(() => new THREE.MeshBasicMaterial({ color: '#7fa6ff', transparent: true }), [])
  const travel = useRef(0)
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1)
    const s = useStore.getState()
    const rm = reducedMotion(s)
    const vessel = REGISTRY.find((m) => md(m).part === 'pembuluh')
    const op = vessel ? md(vessel).cur : 0
    // kualitas rendah: butir aliran darah hanya tampil saat sistem peredaran dibuka, supaya ringan di perangkat lambat
    const low = (s.quality === 'otomatis' ? s.autoLevel : s.quality) === 'rendah'
    const show = !!vessel && vessel.visible && op > 0.3 && (!rm || s.system === 'peredaran') && (!low || s.system === 'peredaran')
    for (const [ref, mm] of [[red, mRed], [blue, mBlue]] as const) {
      if (!ref.current) continue
      ref.current.visible = show
      mm.opacity = Math.min(1, op) * (s.system && s.system !== 'peredaran' ? 0.2 : 1)
    }
    if (!show) return
    const pulse = 0.55 + 0.9 * beat(animState.beatPhase)
    travel.current += dt * 0.11 * (animState.bpm / 70) * pulse
    let ir = 0, ib = 0
    paths.forEach((path, i) => {
      const n = per[i]
      for (let k = 0; k < n; k++) {
        const u = ((k / n) + travel.current / path.len) % 1
        path.curve.getPointAt(u, p)
        m4.makeTranslation(p.x, p.y, p.z)
        if (path.kind === 'arteri') red.current!.setMatrixAt(ir++, m4)
        else blue.current!.setMatrixAt(ib++, m4)
      }
    })
    red.current!.instanceMatrix.needsUpdate = true
    blue.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <group name="aliran-darah">
      <instancedMesh ref={red} args={[geo, mRed, nRed]} frustumCulled={false} renderOrder={7} />
      <instancedMesh ref={blue} args={[geo, mBlue, nBlue]} frustumCulled={false} renderOrder={7} />
    </group>
  )
}

const NERVE_STEPS = [
  { from: 0, to: 1.3 },
  { from: 1.3, to: 2.3 },
  { from: 2.3, to: 3.5 },
  { from: 3.6, to: 5.2 },
]
export const NERVE_TOTAL = 6

/** Impuls saraf saat tangan kanan menyentuh benda panas. */
export function NerveImpulse() {
  const curves = useMemo(() => [curveOf(REFLEX.sensory), curveOf(REFLEX_BACK), curveOf(REFLEX.up), curveOf(REFLEX.motor)], [])
  const dot = useRef<THREE.Mesh>(null)
  const glow = useRef<THREE.Mesh>(null)
  const hot = useRef<THREE.Group>(null)
  const colors = ['#ffd84d', '#ff7b39', '#ffd84d', '#7cf0ff']
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffd84d', depthTest: false, transparent: true }), [])
  const gmat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffd84d', transparent: true, opacity: 0.35, depthTest: false }), [])
  useFrame(() => {
    const s = useStore.getState()
    const t0 = s.nerve.t0
    if (t0 == null) {
      animState.nervePhase = -1
      if (dot.current) dot.current.visible = false
      if (glow.current) glow.current.visible = false
      if (hot.current) hot.current.visible = false
      return
    }
    const e = performance.now() / 1000 - t0
    if (hot.current) hot.current.visible = e < NERVE_TOTAL
    let phase = -1
    NERVE_STEPS.forEach((st, i) => { if (e >= st.from && e < st.to) phase = i })
    if (e >= NERVE_STEPS[3].to) phase = 4
    animState.nervePhase = phase
    if (e > NERVE_TOTAL + 2.5) { useStore.setState({ nerve: { t0: null } }); return }
    if (phase >= 0 && phase < 4 && dot.current && glow.current) {
      const st = NERVE_STEPS[phase]
      const u = Math.min(1, (e - st.from) / (st.to - st.from))
      const p = curves[phase].getPointAt(u)
      dot.current.position.copy(p); glow.current.position.copy(p)
      dot.current.visible = glow.current.visible = true
      mat.color.set(colors[phase]); gmat.color.set(colors[phase])
    } else if (dot.current && glow.current) { dot.current.visible = glow.current.visible = false }
  })
  return (
    <group name="impuls-saraf">
      <mesh ref={dot} material={mat} renderOrder={20} visible={false}><sphereGeometry args={[0.009, 12, 10]} /></mesh>
      <mesh ref={glow} material={gmat} renderOrder={19} visible={false}><sphereGeometry args={[0.02, 12, 10]} /></mesh>
      <group ref={hot} position={[-0.352, 0.79, 0.07]} visible={false}>
        <mesh><cylinderGeometry args={[0.028, 0.024, 0.05, 20]} /><meshStandardMaterial color="#c0392b" emissive="#ff5a1f" emissiveIntensity={0.7} /></mesh>
        <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.03, 0.03, 0.008, 20]} /><meshStandardMaterial color="#2b2b2b" /></mesh>
      </group>
    </group>
  )
}

/** Gumpalan makanan yang menempuh saluran cerna. digest.t bernilai 0 sampai 5, satu satuan per tahap. */
export const DIGEST_WEIGHTS = [2.5, 2.5, 4.5, 7, 6]
export function DigestBolus() {
  const curves = useMemo(() => {
    const segs: V3[][] = [[[0, 1.6, 0.078], [0, 1.592, 0.07], [0, 1.585, 0.06]], ESOPHAGUS.slice(1), STOMACH, [...DUODENUM, ...smallIntestine().slice(1)], LARGE_INTESTINE]
    return segs.map(curveOf)
  }, [])
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, dtRaw) => {
    const s = useStore.getState()
    const dt = Math.min(dtRaw, 0.1)
    if (!ref.current) return
    const show = s.system === 'pencernaan' && (s.digest.playing || s.digest.t > 0)
    ref.current.visible = show
    if (!show) return
    let t = s.digest.t
    if (s.digest.playing) {
      const stage = Math.min(4, Math.floor(t))
      t += dt / DIGEST_WEIGHTS[stage]
      if (t >= 5) { t = 5; useStore.setState({ digest: { playing: false, t: 5 } }) }
      else s.digest.t = t
    }
    const stage = Math.min(4, Math.floor(t))
    animState.digestT = t
    animState.digestStage = stage
    ref.current.position.copy(curves[stage].getPointAt(Math.min(1, t - stage)))
  })
  return (
    <mesh ref={ref} renderOrder={20} visible={false} name="gumpalan-makanan">
      <sphereGeometry args={[0.013, 14, 10]} />
      <meshBasicMaterial color="#ffe08a" depthTest={false} transparent />
    </mesh>
  )
}

/** Aliran limfa: butir hijau bergerak pelan menuju vena di bawah tulang selangka kiri. */
export function LymphFlow() {
  const paths = useMemo(() => LYMPH_PATHS.map((p) => { const curve = curveOf(p.pts); return { ...p, curve, len: curve.getLength() } }), [])
  const per = useMemo(() => paths.map((p) => Math.max(3, Math.round(p.len / 0.05))), [paths])
  const n = per.reduce((a, b) => a + b, 0)
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => new THREE.SphereGeometry(0.004, 8, 6), [])
  const mm = useMemo(() => new THREE.MeshBasicMaterial({ color: '#a6f0a8', transparent: true }), [])
  const travel = useRef(0)
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dtRaw) => {
    const s = useStore.getState()
    const lim = REGISTRY.find((m) => md(m).part === 'limfa')
    const tourStop = s.tour.active ? TOUR[s.tour.step]?.id : null
    const show = !!lim && lim.visible && md(lim).cur > 0.3 && (s.system === 'limfatik' || tourStop === 'limfatik')
    if (!ref.current) return
    ref.current.visible = show
    if (!show) return
    travel.current += Math.min(dtRaw, 0.1) * (s.lymphPump ? 0.09 : 0.025) * (reducedMotion(s) ? 0.5 : 1)
    let k = 0
    paths.forEach((path, i) => {
      for (let j = 0; j < per[i]; j++) {
        path.curve.getPointAt(((j / per[i]) + travel.current / path.len) % 1, p)
        m4.makeTranslation(p.x, p.y, p.z)
        ref.current!.setMatrixAt(k++, m4)
      }
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo, mm, n]} frustumCulled={false} renderOrder={7} />
}

/** Sinyal indra: cahaya kecil berjalan dari organ indra ke otak. */
export function SenseSignal() {
  const curves = useMemo(() => Object.fromEntries(Object.entries(sensePaths()).map(([k, v]) => [k, curveOf(v)])) as Record<string, THREE.CatmullRomCurve3>, [])
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => new THREE.SphereGeometry(0.0035, 10, 8), [])
  const mm = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fff2a8', transparent: true }), [])
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const s = useStore.getState()
    if (!ref.current) return
    // sinyal hanya di tampilan sistem Indra, tempat panelnya menjelaskan sinyal itu; di tur, titik cahaya yang melayang di atas
    // telinga mudah terbaca sebagai serpihan lepas, jadi tidak ditampilkan
    const id = s.sense.id
    const show = !s.tour.active && s.system === 'indra' && !!id
    ref.current.visible = show
    if (!show) return
    const dur = id === 'raba' ? 3.2 : 2.2
    const e = (performance.now() / 1000 - s.sense.t0) % (dur + 0.8)
    const u = Math.min(1, e / dur)
    for (let k = 0; k < 6; k++) {
      curves[id].getPointAt(Math.max(0, u - k * 0.025), p)
      const sc = 1 - k * 0.13
      m4.makeScale(sc, sc, sc).setPosition(p.x, p.y, p.z)
      ref.current.setMatrixAt(k, m4)
    }
    ref.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo, mm, 6]} frustumCulled={false} renderOrder={8} />
}

/** Tulang pelipis sisi seberang dianggap pekat: saat kepala dilihat dari samping, telinga sisi kepala seberang (daun telinga, liang,
 *  telinga tengah dan dalam) beserta tulang pelipisnya tidak digambar, sehingga tidak tampak menembus tengkorak tembus pandang di tengah kepala (tur 13). Tidak ada benda
 *  baru yang digambar, jadi kepala tetap ringan; telinga sisi dekat dan tampilan dari depan atau belakang tidak berubah. */
export function EarSides() {
  const scene = useThree((s) => s.scene)
  const cache = useRef<Record<string, THREE.Object3D | undefined>>({})
  useFrame(({ camera }) => {
    const side = Math.abs(camera.position.x) > 0.6 * Math.hypot(camera.position.x, camera.position.z)
    for (const [n, sx] of [['1', 1], ['2', -1]] as const) {
      const far = side && sx * camera.position.x < 0
      for (const key of [`telinga-${n}`, `telinga-dalam-${n}`, `telinga-tulang-${n}`]) {
        let o = cache.current[key]
        if (!o || !o.parent) o = cache.current[key] = scene.getObjectByName(key)
        if (o) o.visible = !far
      }
    }
  })
  return null
}
