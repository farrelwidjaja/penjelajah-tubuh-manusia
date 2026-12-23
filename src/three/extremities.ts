// Tangan, kaki, dan panggul. Dibuat untuk sisi kiri tubuh (x positif), lalu dicerminkan ke sisi kanan.
import * as THREE from 'three'
import { taperTube, blob, slab, along, mirrorGeo, moved, warp, type V3 } from './geo.ts'

const both = (list: THREE.BufferGeometry[]) => [...list, ...list.map(mirrorGeo)]

// ---------- tangan ----------
// Posisi anatomis: telapak menghadap ke depan, sedikit berputar ke dalam; ibu jari di sisi luar.
const HAND_TURN = 0.28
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
export const FINGERS: [number, number, number][] = [[0.0245, -0.088, 0.05], [0.0083, -0.091, 0.055], [-0.0083, -0.089, 0.052], [-0.0235, -0.084, 0.042]]
const fingerPts = (f: [number, number, number]): V3[] => {
  const [x, yb, len] = f
  // jari sedikit merenggang ke ujung (seperti kipas) dan menekuk alami ke arah telapak, sehingga tiap jari terpisah
  return [[x, yb, 0.002], [x * 1.1, yb - len * 0.42, 0.0045], [x * 1.2, yb - len * 0.76, 0.008], [x * 1.27, yb - len, 0.0115]]
}
export const THUMB: V3[] = [[0.03, -0.03, 0.008], [0.042, -0.05, 0.016], [0.047, -0.07, 0.021], [0.046, -0.087, 0.023]]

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
export function handBone(which: 'tangan' | 'ibu-jari' = 'tangan'): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = []
  const t: THREE.BufferGeometry[] = []
  // delapan tulang pergelangan (karpal) dalam dua baris
  for (const [x, y, rx, ry] of [[0.017, -0.008, 0.0062, 0.0055], [0.006, -0.007, 0.0055, 0.005], [-0.005, -0.007, 0.005, 0.0048], [-0.0145, -0.009, 0.004, 0.004], [0.02, -0.021, 0.006, 0.0055], [0.009, -0.022, 0.005, 0.0055], [-0.002, -0.022, 0.0058, 0.0065], [-0.014, -0.021, 0.0058, 0.006]] as const) {
    g.push(moved(blob([rx, ry, 0.0048]), [x, y, 0]))
  }
  // lima tulang telapak (metakarpal) dari baris karpal ke pangkal jari, masing-masing dengan kepala bulat
  const MC: [number, number][] = [[0.009, -0.028], [-0.002, -0.029], [-0.012, -0.028], [-0.019, -0.027]]
  // tulang telapak dibuat lebih pendek dan tulang jari lebih tebal serta rapat, supaya rangka tangan tidak tampak seperti jari panjang
  // yang tipis: metakarpal sekitar 4,5 cm, ruas jari setebal kira-kira 1 cm di pangkal dan menipis ke ujung
  const SH = 0.012
  FINGERS.forEach((f, i) => {
    const [x, yb] = f
    const [mx, my] = MC[i]
    g.push(taperTube([[mx, my, 0], [(mx + x) / 2, (my + yb + SH) / 2, 0.0005], [x, yb + 0.004 + SH, 0.0015]], (t) => 0.0049 - 0.0011 * Math.sin(Math.PI * t), 12, 8))
    g.push(moved(new THREE.SphereGeometry(0.0053, 10, 8), [x, yb + 0.002 + SH, 0.002]))
  })
  for (const f of FINGERS) {
    const curve = along(fingerPts([f[0], f[1] + SH, f[2] * 0.9]))
    for (const [a, b] of [[0.03, 0.44], [0.47, 0.75], [0.77, 0.96]]) {
      const pa = curve(a), pb = curve(b)
      g.push(taperTube([[pa.x, pa.y, pa.z], [pb.x, pb.y, pb.z]], () => 0.0045 - 0.0012 * a, 8, 8))
      g.push(moved(new THREE.SphereGeometry(0.0049 - 0.0012 * a, 10, 8), [pb.x, pb.y, pb.z]))
    }
  }
  // ibu jari tulang dibuat lebih pendek dari jari lain: ujungnya kira-kira setinggi pangkal ruas pertama jari telunjuk
  const tb = THUMB[0]
  const tc = along(THUMB.map((p, i) => (i === 0 ? p : [tb[0] + (p[0] - tb[0]) * 0.8, tb[1] + (p[1] - tb[1]) * 0.8, tb[2] + (p[2] - tb[2]) * 0.8] as V3)))
  t.push(taperTube([[0.019, -0.027, 0.002], [THUMB[0][0], THUMB[0][1], THUMB[0][2]], [tc(0.3).x, tc(0.3).y, tc(0.3).z]], (t) => 0.0038 - 0.0006 * Math.sin(Math.PI * t), 10, 8)) // metakarpal ibu jari
  t.push(moved(new THREE.SphereGeometry(0.0043, 10, 8), [tc(0.3).x, tc(0.3).y, tc(0.3).z]))
  for (const [a, b] of [[0.35, 0.66], [0.7, 1]]) {
    const pa = tc(a), pb = tc(b)
    t.push(taperTube([[pa.x, pa.y, pa.z], [pb.x, pb.y, pb.z]], () => 0.0042, 8, 8))
    t.push(moved(new THREE.SphereGeometry(0.0046, 10, 8), [pb.x, pb.y, pb.z]))
  }
  return both((which === 'ibu-jari' ? t : g).map(toWorld))
}

// ---------- kaki ----------
/** Jari kaki: x pangkal, z pangkal, panjang, jari-jari. Ibu jari di sisi dalam. */
// jari kaki jauh lebih pendek daripada jari tangan: ibu jari kaki sekitar 3,5 cm, jari lain 2 sampai 2,5 cm
export const TOES: [number, number, number, number][] = [[0.089, 0.128, 0.032, 0.0112], [0.102, 0.122, 0.021, 0.0084], [0.112, 0.116, 0.019, 0.0079], [0.12, 0.108, 0.017, 0.0073], [0.127, 0.098, 0.0145, 0.0068]]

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
    const pts: V3[] = [[x, 0.0165, z], [x - 0.001, r * k + 0.0016, z + len * 0.55], [x - 0.0015, r * k * 0.86 + 0.0012, z + len]]
    g.push(taperTube(pts, (t) => r * k * (1 - 0.15 * t), 10, 10))
    g.push(moved(new THREE.SphereGeometry(r * k * 0.86, 10, 8), pts[2]))
  }
  // telapak rata menapak lantai: tumit, sisi luar, bantalan depan, dan jari menyentuh tanah
  return both(g.map((q) => warp(q, (x, y, z) => [x, Math.max(0.0012, y - (z > -0.04 && y < 0.02 ? 0.003 * Math.max(0, 1 - y / 0.02) : 0)), z])))
}

export function footBone(): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = []
  g.push(moved(blob([0.021, 0.014, 0.026]), [0.102, 0.076, -0.008])) // talus, menyambung ke tulang kering
  g.push(moved(new THREE.SphereGeometry(0.0085, 10, 8), [0.087, 0.088, -0.01])) // mata kaki dalam
  g.push(moved(new THREE.SphereGeometry(0.0075, 10, 8), [0.123, 0.082, -0.02])) // mata kaki luar
  g.push(moved(blob([0.018, 0.023, 0.031]), [0.105, 0.036, -0.03], [0.3, 0, 0])) // tulang tumit, menapak tanah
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

/** Tulang panggul utuh: sayap tulang usus yang cekung, mangkuk sendi paha yang memeluk kepala tulang paha, cincin tulang kemaluan dan tulang duduk
 *  yang membentuk lubang obturator, sambungan kemaluan di tengah depan, serta tulang kelangkang dan tulang ekor di belakang yang menyatukan kedua sisi. */
/** fem: panggul perempuan lebih lebar dan lebih landai, rongganya lebih bulat, dan lengkung kemaluannya lebih lebar. */
export function pelvis(fem = false): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = []
  const w = fem ? 1.14 : 1.05
  // sayap dibuat sedikit lebih sempit dan rendah, dengan tepi depan lebih melengkung ke belakang, supaya dari sudut miring kedua sisi tampak seimbang
  const crest = along(([[0.042, 1.0, -0.074], [0.084, 1.022, -0.06], [0.12, 1.012, -0.024], [0.126, 0.985, 0.012], [0.112, 0.958, 0.036]] as V3[]).map(([x, y, z]) => [0.042 + (x - 0.042) * w, fem ? y - 0.01 : y, z] as V3))
  const base = along([[0.04, 0.952, -0.064], [0.056, 0.93, -0.046], [0.068, 0.922, -0.02], [0.074, 0.922, 0.008], [0.098, 0.94, 0.036]])
  const inward = new THREE.Vector3(-1, 0, 0.3).normalize()
  // sayap tulang usus: cekung ke dalam (fossa iliaka), menebal di tepi dan di dekat mangkuk sendi
  g.push(slab((u, v) => {
    const p = base(u).lerp(crest(u), v)
    return p.addScaledVector(inward, 0.019 * Math.sin(Math.PI * Math.min(1, v * 1.1)) * Math.sin(Math.PI * u))
  }, (u, v) => 0.006 + 0.007 * Math.max(0, 1 - v * 2.5) + 0.004 * v ** 6 + 0.003 * (1 - u) ** 2, 28, 14))
  g.push(taperTube([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => { const p = crest(t); return [p.x, p.y, p.z] as V3 }), (t) => 0.0055 + 0.0015 * Math.sin(Math.PI * t), 36, 8)) // tepi atas (krista iliaka)
  // badan tulang di sekitar mangkuk sendi, menyatu dengan dasar sayap, cincin obturator, dan tulang duduk
  const dir = new THREE.Vector3(-1, 0.55, -0.25).normalize()
  const cup = new THREE.Vector3(...FEMUR_HEAD).addScaledVector(dir, 0.027)
  g.push(moved(blob([0.015, 0.019, 0.016]), [cup.x, cup.y, cup.z]))
  // mangkuk sendi (asetabulum): cekungan setengah bola yang memeluk kepala tulang paha
  const shell = new THREE.SphereGeometry(0.0234, 28, 16, 0, Math.PI * 2, 0, 1.95)
  shell.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir))
  g.push(moved(shell, FEMUR_HEAD))
  // bibir mangkuk sendi: busur terbuka di bagian bawah (takik asetabulum)
  const lip = new THREE.TorusGeometry(0.0205, 0.0032, 6, 30, Math.PI * 1.55)
  lip.rotateZ(-Math.PI * 0.27)
  lip.lookAt(new THREE.Vector3(1, -0.4, 0.4))
  g.push(moved(lip, FEMUR_HEAD))
  // cincin tulang kemaluan dan tulang duduk mengelilingi lubang obturator (searah: atas, tengah depan, bawah, belakang)
  const ix = fem ? 0.066 : 0.058
  const ring: V3[] = [
    [0.064, 0.894, 0.014], [0.042, 0.896, 0.034], [0.016, 0.886, 0.046], // cabang atas tulang kemaluan menuju sambungan
    [0.015, 0.868, 0.045], [fem ? 0.034 : 0.03, 0.854, 0.032], // badan dan cabang bawah tulang kemaluan
    [ix - 0.008, 0.846, 0.01], [ix, 0.848, -0.01], // cabang tulang duduk dan benjolan tulang duduk
    [ix + 0.004, 0.866, -0.014], [0.068, 0.882, -0.006], // badan tulang duduk naik ke mangkuk sendi
  ]
  g.push(taperTube(ring, (t) => 0.0084 + 0.0032 * Math.exp(-(((t - 0.67) / 0.08) ** 2)) + 0.002 * Math.exp(-(((t - 0.28) / 0.08) ** 2)), 72, 10, true))
  g.push(moved(blob([0.012, 0.015, 0.013]), [ix + 0.002, 0.851, -0.012])) // benjolan tulang duduk (tempat duduk)
  g.push(moved(blob([0.008, 0.012, 0.008]), [0.019, 0.877, 0.045])) // badan tulang kemaluan
  const out = both(g)
  out.push(moved(blob([0.009, fem ? 0.014 : 0.017, 0.009]), [0, 0.877, 0.046])) // sambungan kemaluan (simfisis)
  // tulang kelangkang (sakrum): lempeng segitiga melengkung ke belakang, di antara kedua sayap, menyambung ke ruas pinggang terbawah
  out.push(slab((u, v) => {
    const half = (0.042 * w) * (1 - v) ** 1.1 + 0.006
    const x = (u * 2 - 1) * half
    return new THREE.Vector3(x, 0.99 - 0.108 * v, -0.07 - 0.026 * Math.sin(Math.PI * v * 0.85) + 0.012 * v + 0.007 * (u * 2 - 1) ** 2)
  }, (u, v) => (0.013 * (1 - v) + 0.005) * (1 - 0.3 * (u * 2 - 1) ** 2) + 0.0012 * Math.cos(v * 26), 16, 18))
  // empat pasang lubang saraf di permukaan depan tulang kelangkang
  for (let i = 0; i < 4; i++) for (const sx of [1, -1]) {
    const v = 0.14 + i * 0.19, half = (0.042 * w) * (1 - v) ** 1.1 + 0.006
    out.push(moved(new THREE.SphereGeometry(0.0032 - 0.0004 * i, 8, 6), [sx * half * 0.45, 0.99 - 0.108 * v, -0.07 - 0.026 * Math.sin(Math.PI * v * 0.85) + 0.012 * v + 0.007 * 0.2 + 0.0065 * (1 - v) + 0.002], [0, 0, 0], [1, 1, 0.4]))
  }
  out.push(taperTube([[0, 0.878, -0.06], [0, 0.866, -0.056], [0, 0.857, -0.049]], (t) => 0.0055 - 0.003 * t, 10, 8)) // tulang ekor
  return out
}
