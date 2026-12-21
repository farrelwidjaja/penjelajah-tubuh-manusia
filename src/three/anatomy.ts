// Titik-titik kerangka dan jalur (pembuluh, saraf, saluran cerna) dalam meter.
// Tubuh menghadap +z; sisi kiri tubuh ada di +x.
import type { V3 } from './geo.ts'

export const J = {
  head: [0, 1.645, 0.005] as V3,
  shoulderL: [0.185, 1.43, -0.01] as V3,
  elbowL: [0.262, 1.15, -0.02] as V3,
  wristL: [0.318, 0.9, 0.02] as V3,
  handL: [0.333, 0.82, 0.028] as V3,
  hipL: [0.088, 0.9, 0] as V3,
  kneeL: [0.098, 0.5, 0.01] as V3,
  ankleL: [0.102, 0.085, -0.012] as V3,
}
export const L = (p: V3, side: 1 | -1): V3 => [p[0] * side, p[1], p[2]]

export const SPINE: V3[] = [
  [0, 1.575, -0.022], [0, 1.5, -0.03], [0, 1.43, -0.055], [0, 1.33, -0.078], [0, 1.22, -0.08],
  [0, 1.12, -0.066], [0, 1.03, -0.052], [0, 0.98, -0.058],
]

export function armPath(side: 1 | -1, inset = 0, dz = 0): V3[] {
  const s = side
  return [
    [s * 0.03, 1.395, 0.0 + dz],
    [s * 0.1, 1.402, -0.004 + dz],
    [s * (0.16 - inset), 1.38, -0.008 + dz],
    [s * (0.2 - inset), 1.32, -0.01 + dz],
    [s * (0.232 - inset), 1.24, -0.012 + dz],
    [s * (0.262 - inset), 1.15, -0.012 + dz],
    [s * (0.292 - inset), 1.02, 0.0 + dz],
    [s * (0.318 - inset), 0.9, 0.02 + dz],
    [s * (0.333 - inset), 0.81, 0.03 + dz],
    [s * (0.336 - inset), 0.772, 0.034 + dz],
  ]
}

export function legPath(side: 1 | -1, inset = 0, dz = 0): V3[] {
  const s = side
  return [
    [0, 0.965, -0.025 + dz],
    [s * 0.045, 0.93, -0.005 + dz],
    [s * (0.08 - inset), 0.88, 0.012 + dz],
    [s * (0.095 - inset), 0.7, 0.014 + dz],
    [s * (0.098 - inset), 0.5, -0.012 + dz],
    [s * (0.1 - inset), 0.3, -0.012 + dz],
    [s * (0.102 - inset), 0.1, -0.004 + dz],
    [s * (0.104 - inset), 0.058, 0.045 + dz],
    [s * (0.106 - inset), 0.046, 0.1 + dz],
  ]
}

// ---------- pembuluh darah ----------
export const AORTA: V3[] = [[0.012, 1.33, 0.035], [0.008, 1.385, 0.03], [0.02, 1.4, 0.0], [0.022, 1.36, -0.045], [0.018, 1.22, -0.05], [0.012, 1.08, -0.04], [0.0, 0.965, -0.025]]
export const VENA_CAVA: V3[] = [[-0.022, 1.0, -0.02], [-0.025, 1.12, -0.03], [-0.024, 1.22, -0.01], [-0.018, 1.29, 0.02], [-0.016, 1.34, 0.025], [-0.015, 1.4, 0.005]]

export type FlowPath = { id: string; pts: V3[]; kind: 'arteri' | 'vena'; r: number }

export function bloodPaths(): FlowPath[] {
  const out: FlowPath[] = []
  out.push({ id: 'aorta', pts: AORTA, kind: 'arteri', r: 0.009 })
  out.push({ id: 'vena-cava', pts: VENA_CAVA, kind: 'vena', r: 0.0095 })
  for (const s of [1, -1] as const) {
    const sn = s === 1 ? 'kiri' : 'kanan'
    out.push({ id: `karotis-${sn}`, kind: 'arteri', r: 0.0042, pts: [[s * 0.012, 1.395, 0.015], [s * 0.02, 1.47, 0.022], [s * 0.026, 1.55, 0.015], [s * 0.032, 1.62, 0.0], [s * 0.025, 1.69, -0.02]] })
    out.push({ id: `jugularis-${sn}`, kind: 'vena', r: 0.0048, pts: [[s * 0.03, 1.66, -0.03], [s * 0.038, 1.58, 0.0], [s * 0.034, 1.48, 0.018], [s * 0.022, 1.41, 0.012], [-0.015, 1.4, 0.005]] })
    out.push({ id: `lengan-a-${sn}`, kind: 'arteri', r: 0.0042, pts: armPath(s, 0.012, 0.012) })
    out.push({ id: `lengan-v-${sn}`, kind: 'vena', r: 0.0045, pts: armPath(s, -0.008, -0.012).slice().reverse() })
    out.push({ id: `kaki-a-${sn}`, kind: 'arteri', r: 0.0052, pts: legPath(s, 0.012, 0.014) })
    out.push({ id: `kaki-v-${sn}`, kind: 'vena', r: 0.0055, pts: legPath(s, -0.006, -0.012).map((p) => [p[0] === 0 ? -0.02 : p[0], p[1], p[2]] as V3).reverse() })
    // sirkulasi paru: arteri pulmonalis membawa darah miskin oksigen (biru), vena pulmonalis membawa yang kaya oksigen (merah)
    out.push({ id: `pulmo-a-${sn}`, kind: 'vena', r: 0.0055, pts: [[0.008, 1.32, 0.05], [s * 0.03, 1.35, 0.03], [s * 0.07, 1.33, 0.01]] })
    out.push({ id: `pulmo-v-${sn}`, kind: 'arteri', r: 0.005, pts: [[s * 0.07, 1.3, -0.005], [s * 0.035, 1.3, 0.0], [0.02, 1.3, 0.015]] })
    // ginjal
    out.push({ id: `renalis-${sn}`, kind: 'arteri', r: 0.003, pts: [[0.012 + s * 0.004, 1.08, -0.04], [s * 0.04, 1.078, -0.05], [s * 0.052, 1.075, -0.055]] })
  }
  return out
}

// ---------- saraf ----------
export const SPINAL_CORD: V3[] = [[0, 1.6, -0.03], [0, 1.575, -0.032], [0, 1.5, -0.042], [0, 1.43, -0.066], [0, 1.33, -0.09], [0, 1.22, -0.092], [0, 1.12, -0.078], [0, 1.04, -0.064]]

export function nervePaths(): { id: string; pts: V3[]; r: number }[] {
  const out = [{ id: 'sumsum', pts: SPINAL_CORD, r: 0.0075 }]
  for (const s of [1, -1] as const) {
    const sn = s === 1 ? 'kiri' : 'kanan'
    out.push({ id: `lengan-${sn}`, r: 0.0036, pts: [[0, 1.44, -0.064], [s * 0.06, 1.43, -0.04], ...armPath(s, 0.004, -0.004).slice(2)] })
    out.push({ id: `kaki-${sn}`, r: 0.0042, pts: [[0, 1.03, -0.064], [s * 0.04, 0.96, -0.07], [s * 0.085, 0.88, -0.045], [s * 0.095, 0.7, -0.035], [s * 0.098, 0.5, -0.04], [s * 0.1, 0.3, -0.03], [s * 0.102, 0.1, -0.02], [s * 0.104, 0.05, 0.04], [s * 0.106, 0.04, 0.11]] })
    // cabang saraf ke ujung jari
    for (const z of [0.016, 0.034, 0.046]) out.push({ id: `jari-${sn}-${z}`, r: 0.0022, pts: [[s * 0.329, 0.83, 0.026], [s * 0.334, 0.8, z], [s * 0.337, 0.772, z]] })
    // akar saraf di sepanjang tulang belakang
    for (let i = 0; i < 6; i++) { const y = 1.4 - i * 0.075; const zc = i < 2 ? -0.07 : -0.088; out.push({ id: `akar-${sn}-${i}`, r: 0.0022, pts: [[0, y, zc], [s * 0.03, y - 0.012, zc + 0.012], [s * 0.06, y - 0.03, zc + 0.03]] }) }
    out.push({ id: `optik-${sn}`, r: 0.0022, pts: [[s * 0.032, 1.638, 0.065], [s * 0.02, 1.64, 0.04], [0, 1.64, 0.02]] })
  }
  return out
}

/** Jalur impuls saat tangan kanan menyentuh benda panas. */
export const REFLEX = {
  sensory: [...armPathRev(-1)],
  up: [[0, 1.44, -0.064], [0, 1.5, -0.042], [0, 1.575, -0.032], [0, 1.64, -0.02], [0, 1.68, 0.0]] as V3[],
  motor: [[0, 1.68, 0.0], [0, 1.64, -0.02], [0, 1.575, -0.032], [0, 1.5, -0.042], [0, 1.44, -0.064], ...armPath(-1, 0.004, -0.004).slice(1)] as V3[],
}
function armPathRev(s: 1 | -1): V3[] {
  return ([[0, 1.44, -0.064], [s * 0.06, 1.43, -0.04], ...armPath(s, 0.004, -0.004).slice(2)] as V3[]).reverse()
}
export const REFLEX_BACK: V3[] = [[0, 1.44, -0.064], [-0.06, 1.43, -0.04], ...armPath(-1, 0.004, -0.004).slice(2, 6)]

// ---------- saluran cerna ----------
export const ESOPHAGUS: V3[] = [[0, 1.585, 0.06], [0, 1.565, 0.015], [0, 1.52, -0.012], [0, 1.42, -0.03], [0.005, 1.3, -0.035], [0.02, 1.21, -0.02], [0.042, 1.172, 0.0]]
export const STOMACH: V3[] = [[0.042, 1.172, 0.0], [0.058, 1.166, 0.016], [0.07, 1.138, 0.032], [0.05, 1.114, 0.038], [0.026, 1.106, 0.04], [0.008, 1.1, 0.038]]
export const DUODENUM: V3[] = [[0.008, 1.1, 0.038], [-0.028, 1.1, 0.02], [-0.04, 1.07, 0.006], [-0.03, 1.045, 0.0], [0.0, 1.045, 0.004], [0.02, 1.055, 0.012]]

export function smallIntestine(): V3[] {
  const pts: V3[] = [[0.02, 1.055, 0.012], [0.05, 1.058, 0.03]]
  const rows = 7
  for (let r = 0; r < rows; r++) {
    const y = 1.048 - r * 0.0165
    const dir = r % 2 === 0 ? -1 : 1
    const n = 9
    for (let i = 0; i <= n; i++) {
      const u = i / n
      const x = dir * (0.062 - 0.124 * u) * (1 - r * 0.03)
      const z = 0.045 + 0.018 * Math.sin(u * Math.PI * 3 + r) + (r % 2 ? 0.006 : -0.004)
      pts.push([x, y + 0.006 * Math.sin(u * Math.PI * 4 + r * 1.3), z])
    }
  }
  pts.push([-0.06, 0.94, 0.035], [-0.08, 0.95, 0.03])
  return pts
}

export const LARGE_INTESTINE: V3[] = [
  [-0.08, 0.95, 0.03], [-0.09, 0.99, 0.032], [-0.092, 1.04, 0.03], [-0.085, 1.075, 0.04], [-0.05, 1.075, 0.068],
  [0.0, 1.068, 0.074], [0.05, 1.075, 0.066], [0.088, 1.095, 0.035], [0.098, 1.05, 0.02], [0.097, 0.99, 0.018],
  [0.085, 0.93, 0.03], [0.045, 0.915, 0.045], [0.01, 0.925, 0.02], [0.0, 0.9, -0.03], [0.0, 0.855, -0.035],
]

export const DIGEST_STAGES = [
  { id: 'mulut', nama: 'Mulut', waktu: 'sekitar 5 sampai 30 detik', teks: 'Gigi mengunyah, air liur mulai mencerna zat tepung.' },
  { id: 'kerongkongan', nama: 'Kerongkongan', waktu: 'sekitar 5 sampai 10 detik', teks: 'Gerak meremas bergelombang mendorong makanan turun.' },
  { id: 'lambung', nama: 'Lambung', waktu: 'sekitar 2 sampai 4 jam', teks: 'Makanan diaduk dengan asam lambung menjadi bubur.' },
  { id: 'usus-halus', nama: 'Usus halus', waktu: 'sekitar 2 sampai 6 jam', teks: 'Zat makanan diserap ke darah lewat jutaan vili.' },
  { id: 'usus-besar', nama: 'Usus besar', waktu: 'sekitar 12 sampai 48 jam', teks: 'Air diserap kembali, sisa makanan menjadi tinja.' },
] as const
