import * as THREE from 'three'
import type { LayerId } from '../data/types.ts'

export type MatData = {
  key: string
  layer: LayerId
  organ?: string
  part?: string
  cur: number
  pickable: boolean
  alphaMul: number
  /** Hanya ada pada model laki-laki (l) atau perempuan (p). */
  sex?: 'l' | 'p'
  baseEmissive: THREE.Color
  baseColor: THREE.Color
}

export const REGISTRY: THREE.MeshStandardMaterial[] = []
const cache = new Map<string, THREE.MeshStandardMaterial>()

type Opts = {
  organ?: string
  part?: string
  roughness?: number
  metalness?: number
  map?: THREE.Texture | null
  emissive?: string
  emissiveIntensity?: number
  side?: THREE.Side
  alphaMul?: number
  sex?: 'l' | 'p'
}

export function mat(key: string, color: string, layer: LayerId, o: Opts = {}) {
  const hit = cache.get(key)
  if (hit) return hit
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness ?? 0.6,
    metalness: o.metalness ?? 0.0,
    map: o.map ?? null,
    emissive: o.emissive ?? '#000000',
    emissiveIntensity: o.emissiveIntensity ?? 1,
    side: o.side ?? THREE.FrontSide,
  })
  const data: MatData = {
    key,
    layer,
    organ: o.organ,
    part: o.part,
    cur: 1,
    pickable: true,
    alphaMul: o.alphaMul ?? 1,
    sex: o.sex,
    baseEmissive: m.emissive.clone(),
    baseColor: m.color.clone(),
  }
  m.userData = data
  cache.set(key, m)
  REGISTRY.push(m)
  return m
}

export const md = (m: THREE.Material) => m.userData as MatData

// ---------- tekstur kecil buatan kode ----------
function canvasTex(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void, repeat: [number, number] = [1, 1]) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  draw(ctx, size)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat[0], repeat[1])
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

let _tex: Record<string, THREE.Texture> | null = null
export function textures() {
  if (_tex) return _tex
  let seed = 7
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  _tex = {
    otot: canvasTex(128, (c, s) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, s, s)
      for (let i = 0; i < 260; i++) {
        const x = r() * s, y = r() * s, len = 10 + r() * 26
        c.strokeStyle = `rgba(90,10,10,${0.1 + r() * 0.16})`
        c.lineWidth = 1 + r()
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + len * 0.25, y + len); c.stroke()
      }
    }, [2, 2]),
    kulit: canvasTex(128, (c, s) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, s, s)
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(120,70,50,${r() * 0.06})`; c.fillRect(r() * s, r() * s, 2, 2) }
    }, [3, 3]),
    tulang: canvasTex(128, (c, s) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, s, s)
      for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(140,120,90,${r() * 0.12})`; c.beginPath(); c.arc(r() * s, r() * s, r() * 2 + 0.5, 0, 7); c.fill() }
    }, [2, 2]),
    organ: canvasTex(128, (c, s) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, s, s)
      for (let i = 0; i < 160; i++) {
        c.strokeStyle = `rgba(120,20,30,${0.05 + r() * 0.1})`
        c.lineWidth = 1
        c.beginPath(); let x = r() * s, y = r() * s; c.moveTo(x, y)
        for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; c.lineTo(x, y) }
        c.stroke()
      }
    }, [2, 2]),
  }
  return _tex
}
