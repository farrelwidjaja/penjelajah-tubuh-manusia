import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OC } from 'three-stdlib'
import * as THREE from 'three'
import gsap from 'gsap'
import { useStore, reducedMotion } from '../state/store.ts'
import { ORGAN_MAP } from '../data/organs.ts'

const HOME_TARGET = new THREE.Vector3(0, 0.92, 0)
const HOME_DIR = new THREE.Vector3(0.32, 0.1, 1).normalize()
export const camInfo = { distance: 3, tweening: false }

/** Jarak supaya bola berjari-jari r muat di area bebas (tidak tertutup panel). */
function fitDistance(camera: THREE.PerspectiveCamera, W: number, H: number, cover: { right: number; bottom: number; left: number; top: number }, halfH: number, halfW: number) {
  const fw = Math.max(120, W - cover.right - cover.left)
  const fh = Math.max(120, H - cover.bottom - cover.top)
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (fh / H)
  const tanH = tanV * (fw / fh)
  return Math.max(halfH / tanV, halfW / tanH)
}

export function CameraRig() {
  const controls = useRef<OC>(null)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const offset = useRef({ x: 0, y: 0 })
  const interacting = useRef(false)
  const lastCmd = useRef(0)
  const tween = useRef<gsap.core.Tween | null>(null)
  /** Tujuan kamera terakhir; perbesar dan perkecil selalu dihitung dari sini, bukan dari posisi di tengah gerak. */
  const goal = useRef({ target: HOME_TARGET.clone(), pos: new THREE.Vector3() })

  const flyTo = (target: THREE.Vector3, pos: THREE.Vector3, instant = false) => {
    const c = controls.current
    if (!c) return
    const rm = reducedMotion(useStore.getState())
    goal.current.target.copy(target); goal.current.pos.copy(pos)
    const proxy = { px: camera.position.x, py: camera.position.y, pz: camera.position.z, tx: c.target.x, ty: c.target.y, tz: c.target.z }
    tween.current?.kill()
    const apply = () => {
      camera.position.set(proxy.px, proxy.py, proxy.pz)
      c.target.set(proxy.tx, proxy.ty, proxy.tz)
      c.update()
      invalidate()
    }
    if (instant || rm) {
      Object.assign(proxy, { px: pos.x, py: pos.y, pz: pos.z, tx: target.x, ty: target.y, tz: target.z })
      apply()
      return
    }
    camInfo.tweening = true
    tween.current = gsap.to(proxy, { px: pos.x, py: pos.y, pz: pos.z, tx: target.x, ty: target.y, tz: target.z, duration: 1.15, ease: 'power3.inOut', onUpdate: apply, onComplete: () => { camInfo.tweening = false } })
  }

  const homePose = () => {
    const s = useStore.getState()
    const d = fitDistance(camera, size.width, size.height, s.cover, 0.98, 0.42) * 1.04
    return { target: HOME_TARGET.clone(), pos: HOME_TARGET.clone().addScaledVector(HOME_DIR, d) }
  }

  const organPose = (id: string) => viewPose(ORGAN_MAP[id])
  const viewPose = (o: { pusat: [number, number, number]; arah: [number, number, number]; ukuran: number }) => {
    const s = useStore.getState()
    const target = new THREE.Vector3(...o.pusat)
    const dir = new THREE.Vector3(...o.arah).normalize()
    const r = o.ukuran
    const d = Math.max(0.5, fitDistance(camera, size.width, size.height, s.cover, r * 2.3 + 0.03, r * 2.3 + 0.03))
    return { target, pos: target.clone().addScaledVector(dir, d) }
  }

  // posisi awal
  useEffect(() => {
    const { target, pos } = homePose()
    goal.current.target.copy(target); goal.current.pos.copy(pos)
    camera.position.copy(pos)
    if (controls.current) { controls.current.target.copy(target); controls.current.update() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // perintah kamera dari antarmuka
  useEffect(() => useStore.subscribe((s) => {
    const cmd = s.camCmd
    if (!cmd || cmd.id === lastCmd.current) return
    lastCmd.current = cmd.id
    // tunggu satu bingkai supaya ukuran panel yang baru terbuka sudah terbaca
    setTimeout(() => {
      const c = controls.current
      if (!c) return
      if (cmd.cmd.kind === 'reset') {
        // tampilan awal utuh: sisa gerak dari seretan dihapus, zoom lensa kembali 1, pusat kembali ke tubuh
        tween.current?.kill()
        camInfo.tweening = false
        if (camera.zoom !== 1) { camera.zoom = 1; camera.updateProjectionMatrix() }
        const sd = (c as unknown as { _sphericalDelta?: { set: (a: number, b: number, c: number) => void } })._sphericalDelta
        sd?.set(0, 0, 0)
        const p = homePose()
        flyTo(p.target, p.pos)
      }
      else if (cmd.cmd.kind === 'fly') { const p = organPose(cmd.cmd.organ); flyTo(p.target, p.pos, cmd.cmd.instant) }
      else if (cmd.cmd.kind === 'view') { const p = viewPose(cmd.cmd); flyTo(p.target, p.pos) }
      else if (cmd.cmd.kind === 'zoom') {
        const from = camInfo.tweening ? goal.current : { target: c.target, pos: camera.position }
        const dirv = from.pos.clone().sub(from.target)
        const len = THREE.MathUtils.clamp(dirv.length() * (cmd.cmd.dir > 0 ? 0.72 : 1.38), c.minDistance, c.maxDistance)
        flyTo(from.target.clone(), from.target.clone().addScaledVector(dirv.normalize(), len))
      }
    }, 120)
  }), []) // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dt) => {
    const s = useStore.getState()
    const c = controls.current
    // geser pusat pandangan ke area yang tidak tertutup panel
    const tx = (s.cover.right - s.cover.left) / 2
    const ty = (s.cover.bottom - s.cover.top) / 2
    const k = s.softMode ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 6)
    offset.current.x += (tx - offset.current.x) * k
    offset.current.y += (ty - offset.current.y) * k
    if (Math.abs(offset.current.x) < 0.5 && Math.abs(offset.current.y) < 0.5 && tx === 0 && ty === 0) {
      if (camera.view?.enabled) camera.clearViewOffset()
    } else {
      camera.setViewOffset(size.width, size.height, offset.current.x, offset.current.y, size.width, size.height)
    }
    if (c) {
      const rm = reducedMotion(s)
      c.autoRotate = s.autoRotate && !rm && !s.selected && !s.tour.active && !interacting.current && !camInfo.tweening && !s.sheet && !s.welcome
      c.autoRotateSpeed = 0.55
      // jaga titik pusat tetap di sekitar tubuh
      c.target.x = THREE.MathUtils.clamp(c.target.x, -0.5, 0.5)
      c.target.y = THREE.MathUtils.clamp(c.target.y, 0.0, 1.8)
      c.target.z = THREE.MathUtils.clamp(c.target.z, -0.4, 0.4)
      camInfo.distance = camera.position.distanceTo(c.target)
    }
  })

  return (
    <OrbitControls
      ref={controls as never}
      makeDefault
      enableDamping
      dampingFactor={0.09}
      minDistance={0.2}
      maxDistance={5}
      rotateSpeed={0.7}
      zoomSpeed={0.8}
      panSpeed={0.7}
      onStart={() => { interacting.current = true }}
      onEnd={() => { interacting.current = false }}
    />
  )
}
