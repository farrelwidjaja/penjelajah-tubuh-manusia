// Tangan, kaki, dan panggul. Dibuat untuk sisi kiri tubuh (x positif), lalu dicerminkan ke sisi kanan.
import * as THREE from 'three'
import { taperTube, blob, slab, along, mirrorGeo, moved, type V3 } from './geo.ts'

const both = (list: THREE.BufferGeometry[]) => [...list, ...list.map(mirrorGeo)]

// ---------- tangan ----------
// Posisi anatomis: telapak menghadap ke depan, sedikit berputar ke dalam; ibu jari di sisi luar.
const HAND_TURN = 0.5
const WRIST: V3 = [0.318, 0.9, 0.02]
const ELBOW: V3 = [0.262, 1.15, -0.02]
const handBasis = () => {
  // sumbu tangan melanjutkan arah lengan bawah supaya pergelangan tidak tertekuk
  const y = new THREE.Vector3(ELBOW[0] - WRIST[0], ELBOW[1] - WRIST[1], ELBOW[2] - WRIST[2]).normalize()
  const n0 = new THREE.Vector3(-Math.sin(HAND_TURN), 0, Math.cos(HAND_TURN))
  const u = new THREE.Vector3().crossVectors(y, n0).normalize()
  const n = new THREE.Vector3().crossVectors(u, y).normalize()
  return new THREE.Matrix4().makeBasis(u, y, n).setPosition(...WRIST)
}
/** Titik dalam koordinat tangan (x: lebar ke arah ibu jari, y: ke atas, z: arah telapak) ke koordinat tubuh. */
export const handPoint = (p: V3): V3 => {
  const q = new THREE.Vector3(...p).applyMatrix4(handBasis())
  return [q.x, q.y, q.z]
}
const toWorld = (g: THREE.BufferGeometry) => { g.applyMatrix4(handBasis()); return g }

/** Jari: x pangkal, y pangkal, panjang. Urutan telunjuk, tengah, manis, kelingking. */
export const FINGERS: [number, number, number][] = [[0.026, -0.091, 0.068], [0.009, -0.095, 0.076], [-0.009, -0.093, 0.071], [-0.025, -0.087, 0.056]]
const fingerPts = (f: [number, number, number]): V3[] => {
  const [x, yb, len] = f
  return [[x, yb, 0.002], [x * 1.06, yb - len * 0.42, 0.005], [x * 1.1, yb - len * 0.76, 0.01], [x * 1.13, yb - len, 0.016]]
}
export const THUMB: V3[] = [[0.03, -0.03, 0.008], [0.047, -0.05, 0.018], [0.058, -0.072, 0.026], [0.062, -0.091, 0.03]]

/** Tangan berdaging (kulit atau otot). k mengecilkan ketebalan, r jari-jari jari. */
export function handFlesh(k: number, r: number): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = []
  g.push(moved(blob([0.027 * k, 0.022, 0.018 * k]), [0, -0.006, 0]))
  g.push(moved(blob([0.04 * k, 0.047, 0.0135 * k], (n) => {
    let d = 0
    if (n.y > 0.2) d -= 0.012 * (n.y - 0.2) * Math.abs(n.x) // menyempit ke pergelangan
    if (n.z > 0.5 && Math.abs(n.x) < 0.6 && Math.abs(n.y) < 0.6) d -= 0.0025 // telapak sedikit cekung
    if (n.y < -0.6) d -= 0.004 * (-n.y - 0.6) // pangkal jari rata
    return d
  }, 30, 22), [0.002, -0.052, 0]))
  g.push(moved(blob([0.016 * k, 0.024, 0.012 * k]), [0.026, -0.042, 0.006], [0, 0, -0.5])) // pangkal ibu jari
  for (const f of FINGERS) {
    const pts = fingerPts(f)
    g.push(taperTube(pts, (t) => r * (1 - 0.24 * t), 14, 10))
    g.push(moved(new THREE.SphereGeometry(r * 0.77, 10, 8), pts[3]))
    g.push(moved(new THREE.SphereGeometry(r * 1.05, 10, 8), pts[0]))
  }
  g.push(taperTube(THUMB, (t) => r * 1.2 * (1 - 0.2 * t), 14, 10))
  g.push(moved(new THREE.SphereGeometry(r * 0.96, 10, 8), THUMB[3]))
  return both(g.map(toWorld))
}

/** Tulang tangan: pergelangan, lima tulang telapak, dan ruas-ruas jari. */
export function handBone(): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = []
  g.push(moved(blob([0.024, 0.017, 0.0085]), [0, -0.02, 0]))
  for (const f of FINGERS) {
    const [x, yb] = f
    g.push(taperTube([[x * 0.5, -0.03, 0], [x * 0.85, -0.062, 0.001], [x, yb, 0.002]], () => 0.0036, 10, 8))
    g.push(moved(new THREE.SphereGeometry(0.0048, 10, 8), [x, yb, 0.002]))
    const curve = along(fingerPts(f))
    for (const [a, b] of [[0.05, 0.4], [0.45, 0.72], [0.77, 1]]) {
      const pa = curve(a), pb = curve(b)
      g.push(taperTube([[pa.x, pa.y, pa.z], [pb.x, pb.y, pb.z]], () => 0.0029 - 0.0006 * a, 6, 8))
      g.push(moved(new THREE.SphereGeometry(0.0035 - 0.0007 * a, 8, 6), [pb.x, pb.y, pb.z]))
    }
  }
  const tc = along(THUMB)
  g.push(taperTube([[0.014, -0.026, 0.003], [THUMB[0][0], THUMB[0][1], THUMB[0][2]], [tc(0.3).x, tc(0.3).y, tc(0.3).z]], () => 0.0039, 8, 8))
  for (const [a, b] of [[0.35, 0.66], [0.7, 1]]) {
    const pa = tc(a), pb = tc(b)
    g.push(taperTube([[pa.x, pa.y, pa.z], [pb.x, pb.y, pb.z]], () => 0.0033, 6, 8))
    g.push(moved(new THREE.SphereGeometry(0.0038, 8, 6), [pb.x, pb.y, pb.z]))
  }
  return both(g.map(toWorld))
}

// ---------- kaki ----------
/** Jari kaki: x pangkal, z pangkal, panjang, jari-jari. Ibu jari di sisi dalam. */
export const TOES: [number, number, number, number][] = [[0.088, 0.128, 0.05, 0.0112], [0.102, 0.122, 0.038, 0.0084], [0.113, 0.116, 0.034, 0.0079], [0.122, 0.108, 0.03, 0.0073], [0.13, 0.098, 0.026, 0.0068]]

export function footFlesh(k: number): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = []
  g.push(moved(blob([0.034 * k, 0.042, 0.034 * k]), [0.102, 0.08, -0.014])) // pergelangan kaki
  g.push(moved(new THREE.SphereGeometry(0.0105 * k, 12, 8), [0.073, 0.082, -0.01])) // mata kaki dalam
  g.push(moved(new THREE.SphereGeometry(0.0105 * k, 12, 8), [0.131, 0.072, -0.024])) // mata kaki luar
  g.push(moved(blob([0.027 * k, 0.028, 0.03 * k]), [0.103, 0.03, -0.03])) // tumit
  g.push(moved(blob([0.04 * k, 0.027 * k, 0.095], (n) => {
    let d = 0
    if (n.z > 0.5) d -= 0.035 * (n.z - 0.5) // ujung depan tumpul tempat jari menyambung
    if (n.y < -0.45) d -= 0.01 * (-n.y - 0.45) // telapak rata
    if (n.z > 0) d += 0.007 * n.z * Math.abs(n.x) // melebar ke arah jari
    if (n.y > 0 && n.z > 0) d -= 0.012 * n.z * n.y // punggung kaki menurun
    if (n.x < -0.5 && n.y < 0 && Math.abs(n.z) < 0.5) d -= 0.006 // lengkung telapak sisi dalam
    return d
  }, 32, 22), [0.106, 0.032, 0.05]))
  for (const [x, z, len, r] of TOES) {
    const pts: V3[] = [[x, 0.019, z], [x - 0.001, 0.017, z + len * 0.55], [x - 0.0015, 0.014, z + len]]
    g.push(taperTube(pts, (t) => r * k * (1 - 0.15 * t), 10, 10))
    g.push(moved(new THREE.SphereGeometry(r * k * 0.86, 10, 8), pts[2]))
  }
  return both(g)
}

export function footBone(): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = []
  g.push(moved(blob([0.021, 0.014, 0.026]), [0.102, 0.076, -0.008])) // talus, menyambung ke tulang kering
  g.push(moved(new THREE.SphereGeometry(0.0085, 10, 8), [0.087, 0.088, -0.01])) // mata kaki dalam
  g.push(moved(new THREE.SphereGeometry(0.0075, 10, 8), [0.123, 0.082, -0.02])) // mata kaki luar
  g.push(moved(blob([0.016, 0.02, 0.03]), [0.105, 0.046, -0.03], [0.35, 0, 0])) // tulang tumit
  g.push(moved(blob([0.03, 0.013, 0.026]), [0.105, 0.054, 0.03])) // tulang pangkal kaki
  for (let i = 0; i < 5; i++) {
    const [x, z, len, r] = TOES[i]
    const xb = 0.094 + i * 0.0085
    g.push(taperTube([[xb, 0.05, 0.05], [x, 0.024, z - 0.008]], () => (i === 0 ? 0.0055 : 0.0038), 8, 8))
    g.push(moved(new THREE.SphereGeometry(i === 0 ? 0.0068 : 0.0049, 10, 8), [x, 0.024, z - 0.008]))
    const segs = i === 0 ? [[0.1, 0.55], [0.6, 1]] : [[0.1, 0.45], [0.5, 0.74], [0.78, 1]]
    for (const [a, b] of segs) {
      g.push(taperTube([[x, 0.02, z + len * a], [x - 0.001, 0.016, z + len * b]], () => r * 0.42, 6, 8))
      g.push(moved(new THREE.SphereGeometry(r * 0.5, 8, 6), [x - 0.001, 0.016, z + len * b]))
    }
  }
  return both(g)
}

// ---------- panggul ----------
export const FEMUR_HEAD: V3 = [0.082, 0.905, 0.004]

/** Tulang panggul utuh: sayap tulang usus, mangkuk sendi paha yang memeluk kepala tulang paha, tulang kemaluan, dan tulang duduk. */
/** fem: panggul perempuan lebih lebar dan lebih landai, rongganya lebih bulat, dan lengkung kemaluannya lebih lebar. */
export function pelvis(fem = false): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = []
  const w = fem ? 1.09 : 1
  const crest = along(([[0.04, 1.005, -0.072], [0.085, 1.03, -0.058], [0.122, 1.02, -0.02], [0.128, 0.99, 0.018], [0.118, 0.965, 0.04]] as V3[]).map(([x, y, z]) => [x * w, fem ? y - 0.01 : y, z] as V3))
  const base = along([[0.036, 0.955, -0.064], [0.056, 0.93, -0.046], [0.072, 0.92, -0.018], [0.082, 0.918, 0.008], [0.1, 0.94, 0.034]])
  const inward = new THREE.Vector3(-1, 0, 0.35).normalize()
  g.push(slab((u, w) => {
    const p = base(u).lerp(crest(u), w)
    return p.addScaledVector(inward, 0.011 * Math.sin(Math.PI * w) * Math.sin(Math.PI * u))
  }, (u, w) => 0.007 + 0.005 * Math.max(0, 1 - w * 3) + 0.003 * w ** 4 + 0.002 * (1 - u), 24, 12))
  // tepi atas tulang usus sedikit menebal
  g.push(taperTube([0, 0.25, 0.5, 0.75, 1].map((t) => { const p = crest(t); return [p.x, p.y, p.z] as V3 }), () => 0.0052, 30, 8))
  // mangkuk sendi: menyatu dengan dasar tulang usus, kepala tulang paha duduk di dalamnya
  g.push(moved(blob([0.021, 0.027, 0.027]), [0.064, 0.912, -0.002]))
  const rim = new THREE.TorusGeometry(0.0215, 0.0045, 8, 28)
  rim.lookAt(new THREE.Vector3(1, -0.35, 0.35))
  g.push(moved(rim, FEMUR_HEAD))
  // tulang kemaluan menuju sambungan di tengah depan
  g.push(taperTube([[0.07, 0.906, 0.018], [0.045, 0.9, 0.037], [0.012, 0.892, 0.045]], (t) => 0.0092 - 0.001 * t, 16, 10))
  // tulang duduk dan cabang bawahnya, membentuk lubang kecil di bawah sendi
  const ix = fem ? 0.068 : 0.058 // tulang duduk perempuan lebih berjauhan
  g.push(taperTube([[0.064, 0.9, -0.016], [(0.062 + ix) / 2 + 0.002, 0.878, -0.022], [ix, 0.857, -0.02]], (t) => 0.0095 + 0.002 * t, 12, 10))
  g.push(moved(blob([0.012, 0.016, 0.015]), [ix, 0.855, -0.018]))
  g.push(taperTube(fem ? [[ix - 0.002, 0.85, -0.008], [0.05, 0.856, 0.014], [0.03, 0.87, 0.034], [0.012, 0.88, 0.044]] : [[0.056, 0.85, -0.008], [0.044, 0.852, 0.014], [0.026, 0.865, 0.034], [0.012, 0.878, 0.044]], () => 0.0068, 16, 8))
  const out = both(g)
  out.push(moved(blob([0.012, fem ? 0.016 : 0.019, 0.01]), [0, 0.886, 0.046])) // sambungan tulang kemaluan
  return out
}
