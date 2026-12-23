// Titik-titik kerangka dan jalur (pembuluh, saraf, saluran cerna) dalam meter.
// Tubuh menghadap +z; sisi kiri tubuh ada di +x.
import type { V3 } from './geo.ts'
import { handPoint, FINGERS, THUMB, TOES } from './extremities.ts'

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
/** Pusat bola mata; s = 1 mata kiri. */
export const EYE = (s: 1 | -1): V3 => [s * 0.0295, 1.638, 0.069]
/** Tinggi pusat ginjal; ginjal kanan sedikit lebih rendah karena ada hati di atasnya. */
export const KIDNEY_Y = (s: 1 | -1) => (s === 1 ? 1.096 : 1.082)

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

/** Cabang di telapak tangan: lengkung telapak lalu ke tiap jari (koordinat tangan, lihat extremities.ts). */
function handBranches(s: 1 | -1, kind: 'arteri' | 'vena', id: string, dz: number): FlowPath[] {
  const H = (p: V3): V3 => { const q = handPoint(p); return [q[0] * s, q[1], q[2]] }
  const out: FlowPath[] = []
  const arch: V3[] = [[-0.022, -0.01, dz], [-0.026, -0.045, dz], [-0.005, -0.066, dz], [0.02, -0.058, dz], [0.03, -0.03, dz]]
  out.push({ id: `${id}-lengkung`, kind, r: 0.0022, pts: (kind === 'arteri' ? arch : arch.slice().reverse()).map(H) })
  for (const f of FINGERS) {
    const [x, yb, len] = f
    const pts: V3[] = [[x * 0.6, -0.064, dz], [x, yb, dz * 0.6], [x * 1.08, yb - len * 0.6, 0.004 + dz * 0.3], [x * 1.12, yb - len * 0.92, 0.012]]
    out.push({ id: `${id}-jari-${x}`, kind, r: 0.0014, pts: (kind === 'arteri' ? pts : pts.slice().reverse()).map(H) })
  }
  const th: V3[] = [[0.026, -0.03, dz], ...THUMB.slice(1)]
  out.push({ id: `${id}-ibujari`, kind, r: 0.0015, pts: (kind === 'arteri' ? th : th.slice().reverse()).map(H) })
  return out
}
/** Cabang di punggung kaki ke tiap jari. */
function footBranches(s: 1 | -1, kind: 'arteri' | 'vena', id: string, dy: number): FlowPath[] {
  const out: FlowPath[] = []
  const M = (p: V3): V3 => [p[0] * s, p[1], p[2]]
  const arch: V3[] = [[0.086, 0.05 + dy, 0.075], [0.1, 0.054 + dy, 0.07], [0.116, 0.05 + dy, 0.072], [0.13, 0.043 + dy, 0.08]]
  out.push({ id: `${id}-lengkung`, kind, r: 0.0022, pts: (kind === 'arteri' ? arch : arch.slice().reverse()).map(M) })
  for (const [x, z, len] of TOES) {
    const pts: V3[] = [[x, 0.046 + dy, 0.078], [x, 0.03 + dy, z], [x - 0.0012, 0.022 + dy, z + len * 0.85]]
    out.push({ id: `${id}-jari-${x}`, kind, r: 0.0014, pts: (kind === 'arteri' ? pts : pts.slice().reverse()).map(M) })
  }
  return out
}

export function bloodPaths(): FlowPath[] {
  const out: FlowPath[] = []
  out.push({ id: 'aorta', pts: AORTA, kind: 'arteri', r: 0.009 })
  out.push({ id: 'vena-cava', pts: VENA_CAVA, kind: 'vena', r: 0.0095 })
  for (const s of [1, -1] as const) {
    const sn = s === 1 ? 'kiri' : 'kanan'
    out.push({ id: `karotis-${sn}`, kind: 'arteri', r: 0.0032, pts: [[s * 0.012, 1.395, 0.015], [s * 0.02, 1.47, 0.022], [s * 0.026, 1.55, 0.015], [s * 0.032, 1.62, 0.0], [s * 0.025, 1.69, -0.02]] })
    out.push({ id: `jugularis-${sn}`, kind: 'vena', r: 0.0037, pts: [[s * 0.03, 1.66, -0.03], [s * 0.038, 1.58, 0.0], [s * 0.034, 1.48, 0.018], [s * 0.022, 1.41, 0.012], [-0.015, 1.4, 0.005]] })
    // lengan: arteri brakialis bercabang di siku menjadi arteri radialis dan ulnaris, lalu masuk ke lengkung telapak
    const armA = armPath(s, 0.012, 0.012)
    const wristA = handPoint([0, -0.008, 0.004]); const wA: V3 = [wristA[0] * s, wristA[1], wristA[2]]
    // arteri subklavia naik melengkung di atas rusuk pertama di belakang tulang selangka, menjadi arteri aksila di ketiak, lalu arteri brakialis di sisi dalam lengan atas
    armA[5] = [s * 0.25, 1.15, 0.008]
    out.push({ id: `lengan-a-${sn}`, kind: 'arteri', r: 0.0042, pts: [s === 1 ? [0.02, 1.402, -0.002] : [-0.01, 1.406, 0.012], [s * 0.04, 1.428, 0.006], [s * 0.075, 1.437, 0.006], [s * 0.11, 1.428, 0.004], [s * 0.142, 1.405, 0.0], [s * 0.172, 1.365, -0.004], [s * 0.203, 1.305, 0.0], [s * 0.229, 1.235, 0.006], armA[5]] })
    const radA = handPoint([0.022, -0.008, 0.004]); const ulnA = handPoint([-0.022, -0.008, 0.004])
    out.push({ id: `radialis-${sn}`, kind: 'arteri', r: 0.003, pts: [armA[5], [s * 0.285, 1.04, 0.008], [s * 0.306, 0.95, 0.022], [radA[0] * s, radA[1], radA[2]]] })
    out.push({ id: `ulnaris-${sn}`, kind: 'arteri', r: 0.003, pts: [armA[5], [s * 0.27, 1.04, 0.004], [s * 0.29, 0.95, 0.012], [ulnA[0] * s, ulnA[1], ulnA[2]]] })
    out.push(...handBranches(s, 'arteri', `tangan-a-${sn}`, 0.006))
    void wA
    // vena lengan: dari punggung tangan naik lewat vena sefalika dan basilika
    const armV = armPath(s, -0.008, -0.012)
    out.push(...handBranches(s, 'vena', `tangan-v-${sn}`, -0.007))
    const radV = handPoint([0.024, -0.006, -0.008]); const ulnV = handPoint([-0.024, -0.006, -0.008])
    out.push({ id: `sefalika-${sn}`, kind: 'vena', r: 0.0032, pts: [[radV[0] * s, radV[1], radV[2]], [s * 0.31, 0.96, 0.02], [s * 0.292, 1.05, 0.006], armV[5]] })
    out.push({ id: `basilika-${sn}`, kind: 'vena', r: 0.0032, pts: [[ulnV[0] * s, ulnV[1], ulnV[2]], [s * 0.288, 0.96, 0.004], [s * 0.272, 1.05, -0.012], armV[5]] })
    out.push({ id: `lengan-v-${sn}`, kind: 'vena', r: 0.0045, pts: ([[s * 0.022, 1.41, 0.012], [s * 0.05, 1.43, 0.016], [s * 0.085, 1.437, 0.014], [s * 0.12, 1.425, 0.008], [s * 0.15, 1.4, -0.004], [s * 0.178, 1.362, -0.012], [s * 0.208, 1.315, -0.018], [s * 0.24, 1.24, -0.022], armV[5]] as V3[]).reverse() })
    // tungkai: arteri femoralis turun ke lutut lalu bercabang ke depan dan belakang tungkai bawah, sampai ke punggung kaki
    const legA = legPath(s, 0.012, 0.014)
    out.push({ id: `kaki-a-${sn}`, kind: 'arteri', r: 0.0052, pts: legA.slice(0, 5) })
    // arteri paha dalam (profunda femoris) dan cabang melingkar ke otot paha depan
    out.push({ id: `profunda-${sn}`, kind: 'arteri', r: 0.0034, pts: [legA[2], [s * 0.096, 0.84, -0.006], [s * 0.112, 0.74, -0.02], [s * 0.108, 0.62, -0.026]] })
    out.push({ id: `sirkumfleksa-${sn}`, kind: 'arteri', r: 0.0022, pts: [legA[2], [s * 0.112, 0.86, 0.022], [s * 0.134, 0.8, 0.026], [s * 0.138, 0.7, 0.022]] })
    out.push({ id: `tibialis-dpn-${sn}`, kind: 'arteri', r: 0.0032, pts: [legA[4], [s * 0.094, 0.4, 0.012], [s * 0.096, 0.2, 0.012], [s * 0.1, 0.09, 0.02], [s * 0.1, 0.06, 0.06], [s * 0.1, 0.054, 0.072]] })
    out.push({ id: `tibialis-blk-${sn}`, kind: 'arteri', r: 0.003, pts: [legA[4], [s * 0.092, 0.4, -0.03], [s * 0.088, 0.2, -0.03], [s * 0.084, 0.085, -0.02], [s * 0.086, 0.04, 0.01], [s * 0.096, 0.03, 0.06]] })
    out.push(...footBranches(s, 'arteri', `telapak-a-${sn}`, 0.004))
    const legV = legPath(s, -0.006, -0.012).map((p) => [p[0] === 0 ? -0.02 : p[0], p[1], p[2]] as V3)
    out.push(...footBranches(s, 'vena', `telapak-v-${sn}`, 0.008))
    out.push({ id: `safena-${sn}`, kind: 'vena', r: 0.0032, pts: [[s * 0.086, 0.054, 0.075], [s * 0.074, 0.085, 0.0], [s * 0.078, 0.3, -0.012], [s * 0.082, 0.5, -0.02], legV[4]] })
    out.push({ id: `profunda-v-${sn}`, kind: 'vena', r: 0.0036, pts: [[s * 0.102, 0.62, -0.032], [s * 0.106, 0.74, -0.026], [s * 0.09, 0.84, -0.012], legV[2]] })
    out.push({ id: `kaki-v-${sn}`, kind: 'vena', r: 0.0055, pts: legV.slice(0, 5).reverse() })
    // sirkulasi paru: arteri pulmonalis membawa darah miskin oksigen (biru), vena pulmonalis membawa yang kaya oksigen (merah)
    // batang keluar dari bilik kanan di depan pangkal aorta, naik, lalu bercabang; cabang kanan lewat di belakang aorta naik dan vena kava atas
    out.push({ id: `pulmo-a-${sn}`, kind: 'vena', r: 0.0058, pts: s > 0
      ? [[0.02, 1.335, 0.058], [0.026, 1.362, 0.066], [0.028, 1.38, 0.05], [0.04, 1.378, 0.026], [0.07, 1.34, 0.008]]
      : [[0.02, 1.335, 0.058], [0.026, 1.362, 0.066], [0.028, 1.38, 0.05], [0.006, 1.374, 0.008], [-0.035, 1.358, 0.008], [-0.07, 1.33, 0.008]] })
    out.push({ id: `pulmo-v-${sn}`, kind: 'arteri', r: 0.005, pts: [[s * 0.07, 1.3, -0.005], [s * 0.035, 1.3, 0.0], [0.02, 1.3, 0.015]] })
    // ginjal
    // vena porta: terbentuk di belakang leher pankreas dari vena limpa dan vena usus, naik ke hilum hati, lalu bercabang kanan dan kiri di dalam hati
    if (s === 1) out.push({ id: 'porta', kind: 'vena', r: 0.0058, pts: [[0.004, 1.03, 0.026], [-0.004, 1.06, 0.0], [-0.016, 1.088, -0.002], [-0.03, 1.112, 0.004], [-0.046, 1.126, 0.008], [-0.075, 1.136, 0.004]] })
    if (s === 1) out.push({ id: 'porta-kiri', kind: 'vena', r: 0.0034, pts: [[-0.03, 1.112, 0.004], [-0.018, 1.13, 0.016], [0.0, 1.145, 0.026]] })
    if (s === 1) out.push({ id: 'porta-limpa', kind: 'vena', r: 0.0036, pts: [[0.096, 1.128, -0.044], [0.06, 1.106, -0.034], [0.02, 1.08, -0.016], [-0.004, 1.06, 0.0]] })
    out.push({ id: `renalis-${sn}`, kind: 'arteri', r: 0.003, pts: [[0.012 + s * 0.004, 1.08, -0.04], [s * 0.04, 1.078, -0.05], [s * 0.052, 1.075, -0.055]] })
  }
  return out
}

// ---------- limfatik ----------
/** Kelenjar getah bening: x, y, z, jari-jari. */
export const LYMPH_NODES: [number, number, number, number][] = [
  ...([1, -1] as const).flatMap((s) => [
    [s * 0.03, 1.52, 0.02, 0.005], [s * 0.034, 1.49, 0.01, 0.0045], [s * 0.04, 1.46, 0.0, 0.004], // leher
    [s * 0.13, 1.37, -0.01, 0.006], [s * 0.14, 1.355, 0.005, 0.005], [s * 0.125, 1.35, -0.02, 0.0045], // ketiak
    [s * 0.07, 0.9, 0.05, 0.0055], [s * 0.08, 0.89, 0.04, 0.005], [s * 0.062, 0.88, 0.046, 0.0045], // lipat paha
  ] as [number, number, number, number][]),
  [0.0, 1.37, 0.02, 0.005], [0.012, 1.35, 0.01, 0.0045], [-0.012, 1.34, 0.012, 0.0045], // dada
  [0.0, 1.0, 0.0, 0.0055], [0.02, 0.99, -0.005, 0.005], [-0.02, 1.01, -0.005, 0.005], [0.01, 1.03, -0.01, 0.0045], // perut
]
/** Pembuluh limfa utama: dari tungkai dan lengan menuju saluran dada, lalu bermuara ke vena di bawah tulang selangka kiri. */
export const LYMPH_PATHS: { id: string; pts: V3[]; r: number }[] = [
  { id: 'duktus', r: 0.0022, pts: [[0, 0.98, -0.04], [0.004, 1.08, -0.05], [0.006, 1.2, -0.06], [0.01, 1.33, -0.05], [0.02, 1.43, -0.02], [0.04, 1.44, 0.0], [0.055, 1.43, 0.008]] },
  ...([1, -1] as const).flatMap((s) => [
    { id: `tungkai-${s}`, r: 0.0016, pts: [[s * 0.098, 0.06, 0.05], [s * 0.09, 0.3, 0.02], [s * 0.088, 0.55, 0.03], [s * 0.08, 0.8, 0.04], [s * 0.07, 0.9, 0.05], [s * 0.03, 0.95, 0.0], [0, 0.98, -0.04]] as V3[] },
    { id: `lengan-${s}`, r: 0.0016, pts: [[s * 0.32, 0.86, 0.03], [s * 0.3, 0.98, 0.02], [s * 0.27, 1.13, 0.0], [s * 0.2, 1.3, -0.01], [s * 0.13, 1.37, -0.01], [s * 0.08, 1.42, 0.0], [s * 0.055, 1.43, 0.008]] as V3[] },
    { id: `leher-${s}`, r: 0.0014, pts: [[s * 0.03, 1.56, 0.02], [s * 0.032, 1.5, 0.015], [s * 0.04, 1.46, 0.0], [s * 0.055, 1.43, 0.008]] as V3[] },
  ]),
]

// ---------- saraf ----------
/** Sumsum tulang belakang di dalam saluran tulang belakang, berakhir meruncing di ruas pinggang 1 sampai 2. */
export const SPINAL_CORD: V3[] = [[0, 1.6, -0.032], [0, 1.575, -0.039], [0, 1.5, -0.048], [0, 1.43, -0.073], [0, 1.33, -0.097], [0, 1.22, -0.099], [0, 1.15, -0.09], [0, 1.1, -0.083], [0, 1.072, -0.081]]
/** Saraf utama lengan (saraf medianus) dari pleksus brakialis sampai telapak. */
export function armNerve(s: 1 | -1): V3[] {
  const p = armPath(s, 0.004, -0.004)
  const w = handPoint([0.004, -0.03, 0.006])
  return [[0, 1.44, -0.073], [s * 0.035, 1.43, -0.055], [s * 0.08, 1.415, -0.03], ...p.slice(2, 8), [w[0] * s, w[1], w[2]]]
}

export function nervePaths(): { id: string; pts: V3[]; r: number; taper?: number }[] {
  const out: { id: string; pts: V3[]; r: number; taper?: number }[] = [{ id: 'sumsum', pts: SPINAL_CORD, r: 0.0055, taper: 0.78 }]
  // cauda equina: berkas akar saraf yang turun di dalam saluran tulang pinggang
  // sumsum berakhir runcing (konus) setinggi ruas pinggang 1 sampai 2; di bawahnya akar-akar saraf turun terurai seperti ekor kuda
  // untaian dibuat cukup tebal dan merenggang supaya dari belakang terbaca sebagai berkas helai pucat yang terpisah, bukan lanjutan sumsum
  for (const dx of [-0.0084, -0.0063, -0.0042, -0.0021, 0, 0.0021, 0.0042, 0.0063, 0.0084]) out.push({ id: `cauda-${dx}`, r: 0.0011, pts: [[dx * 0.12, 1.08, -0.0815], [dx * 0.6, 1.05, -0.0805], [dx * 0.95, 1.0, -0.081], [dx * 1.15, 0.96, -0.079], [dx * 1.6, 0.925, -0.073]] })
  out.push({ id: 'filum', r: 0.0006, pts: [[0, 1.072, -0.081], [0, 1.0, -0.08], [0, 0.93, -0.072]] }) // filum terminale
  for (const s of [1, -1] as const) {
    const sn = s === 1 ? 'kiri' : 'kanan'
    // pleksus brakialis: akar dari ruas leher bawah bergabung lalu bercabang tiga di lengan
    for (const y of [1.5, 1.47, 1.44]) out.push({ id: `pleksus-${sn}-${y}`, r: 0.0022, pts: [[0, y, -0.06], [s * 0.04, y - 0.02, -0.045], [s * 0.09, 1.41, -0.026], [s * 0.14, 1.39, -0.014]] })
    const med = armNerve(s)
    out.push({ id: `lengan-${sn}`, r: 0.0032, pts: med })
    const ul = handPoint([-0.03, -0.04, 0.004]); const rd = handPoint([0.03, -0.012, -0.008])
    out.push({ id: `ulnaris-${sn}`, r: 0.0026, pts: [[s * 0.14, 1.39, -0.014], [s * 0.2, 1.3, -0.026], [s * 0.245, 1.17, -0.04], [s * 0.27, 1.06, -0.016], [s * 0.296, 0.95, 0.004], [ul[0] * s, ul[1], ul[2]]] })
    out.push({ id: `radialis-${sn}`, r: 0.0026, pts: [[s * 0.14, 1.39, -0.014], [s * 0.2, 1.33, -0.035], [s * 0.245, 1.24, -0.04], [s * 0.272, 1.15, -0.012], [s * 0.3, 1.03, 0.008], [s * 0.318, 0.94, 0.022], [rd[0] * s, rd[1], rd[2]]] })
    // saraf jari dari telapak
    for (const f of FINGERS) {
      const [x, yb, len] = f
      const pts = ([[x * 0.4, -0.04, 0.006], [x, yb, 0.008], [x * 1.1, yb - len * 0.8, 0.012]] as V3[]).map((p) => { const q = handPoint(p); return [q[0] * s, q[1], q[2]] as V3 })
      out.push({ id: `jari-${sn}-${x}`, r: 0.0016, pts })
    }
    // saraf skiatik: dari pleksus di panggul turun di belakang paha, bercabang di lutut
    out.push({ id: `kaki-${sn}`, r: 0.0042, pts: [[s * 0.012, 0.975, -0.08], [s * 0.04, 0.94, -0.072], [s * 0.075, 0.895, -0.056], [s * 0.092, 0.82, -0.045], [s * 0.095, 0.7, -0.038], [s * 0.098, 0.54, -0.04]] })
    out.push({ id: `tibialis-${sn}`, r: 0.003, pts: [[s * 0.098, 0.54, -0.04], [s * 0.098, 0.4, -0.038], [s * 0.096, 0.2, -0.03], [s * 0.088, 0.085, -0.022], [s * 0.094, 0.03, 0.02], [s * 0.1, 0.025, 0.09]] })
    out.push({ id: `peroneus-${sn}`, r: 0.0026, pts: [[s * 0.098, 0.54, -0.04], [s * 0.118, 0.48, -0.02], [s * 0.112, 0.3, 0.004], [s * 0.106, 0.1, 0.012], [s * 0.104, 0.06, 0.06], [s * 0.1, 0.048, 0.1]] })
    // akar saraf di sepanjang tulang belakang, keluar dari sumsum (atas) dan dari cauda equina (bawah)
    for (let i = 0; i < 6; i++) {
      const y = 1.4 - i * 0.075
      const cord = y > 1.1 ? cordZ(y) : -0.08
      out.push({ id: `akar-${sn}-${i}`, r: 0.0022, pts: [[0, y, cord], [s * 0.03, y - 0.014, cord + 0.014], [s * 0.06, y - 0.032, cord + 0.032]] })
    }
    // saraf vagus: dari batang otak turun di leher di samping arteri karotis, ke jantung, paru, dan lambung
    out.push({ id: `vagus-${sn}`, r: 0.0018, pts: [[s * 0.01, 1.61, -0.025], [s * 0.022, 1.56, -0.006], [s * 0.024, 1.47, 0.01], [s * 0.02, 1.4, 0.0], [s * 0.022, 1.33, -0.02], [s * 0.012, 1.24, -0.03], [s * 0.012, 1.19, -0.018], [s * 0.03, 1.165, 0.0]] })
    // saraf optik: dari belakang bola mata ke belakang dan ke tengah, bersilang (kiasma) tepat di depan tangkai hipofisis, lalu jalur optik masuk ke otak
    const e = EYE(s)
    // saraf optik pendek: pangkalnya saja, sekitar 2 cm dari belakang bola mata ke arah tengah kepala, supaya dari samping tidak
    // tampak sebagai tangkai panjang yang mencapai telinga dalam
    out.push({ id: `optik-${sn}`, r: 0.0019, pts: [[e[0] * 0.97, e[1], e[2] - 0.0088], [s * 0.025, 1.6394, 0.0545], [s * 0.0205, 1.6402, 0.0475]] })
  }
  return out
}
function cordZ(y: number) {
  for (let i = 0; i < SPINAL_CORD.length - 1; i++) {
    const a = SPINAL_CORD[i], b = SPINAL_CORD[i + 1]
    if (y <= a[1] && y >= b[1]) return a[2] + ((y - a[1]) / (b[1] - a[1])) * (b[2] - a[2])
  }
  return SPINAL_CORD[SPINAL_CORD.length - 1][2]
}

/** Jalur sinyal tiap indra menuju otak, dipakai animasi sistem indra. */
export function sensePaths(): Record<'lihat' | 'dengar' | 'cium' | 'kecap' | 'raba', V3[]> {
  const e = EYE(1)
  return {
    lihat: [[e[0], e[1], e[2] - 0.008], [0.019, 1.641, 0.042], [0.004, 1.645, 0.024], [-0.012, 1.651, 0.008], [-0.025, 1.665, -0.02], [-0.028, 1.685, -0.062]],
    dengar: [[0.0595, 1.636, -0.004], [0.04, 1.634, -0.012], [0.034, 1.634, -0.014], [0.012, 1.632, -0.022], [0.03, 1.648, -0.01], [0.058, 1.662, -0.002]],
    cium: [[0, 1.632, 0.062], [0, 1.645, 0.05], [0.006, 1.652, 0.032], [0.014, 1.662, 0.018]],
    kecap: [[0, 1.582, 0.065], [0.008, 1.59, 0.03], [0.006, 1.61, -0.012], [0.006, 1.63, -0.024], [0.03, 1.665, -0.005]],
    raba: [...armNerve(-1).slice().reverse(), [0, 1.5, -0.048], [0, 1.575, -0.039], [0, 1.62, -0.026], [-0.01, 1.66, -0.012], [-0.03, 1.715, -0.012]],
  }
}

/** Jalur impuls saat tangan kanan menyentuh benda panas. */
export const REFLEX = {
  sensory: armNerve(-1).slice().reverse(),
  up: [[0, 1.44, -0.073], [0, 1.5, -0.048], [0, 1.575, -0.039], [0, 1.62, -0.026], [0, 1.66, -0.012], [0, 1.69, 0.0]] as V3[],
  motor: [[0, 1.69, 0.0], [0, 1.66, -0.012], [0, 1.62, -0.026], [0, 1.575, -0.039], [0, 1.5, -0.048], ...armNerve(-1)] as V3[],
}
export const REFLEX_BACK: V3[] = armNerve(-1).slice(0, 6)

// ---------- saluran cerna ----------
export const ESOPHAGUS: V3[] = [[0, 1.585, 0.06], [0, 1.565, 0.015], [0, 1.52, -0.012], [0, 1.42, -0.03], [0.005, 1.3, -0.035], [0.02, 1.21, -0.02], [0.04, 1.178, -0.004], [0.052, 1.168, 0.006]]
/** Lambung bentuk J: fundus, badan, antrum, pilorus. */
export const STOMACH: V3[] = [[0.068, 1.172, 0.004], [0.084, 1.152, 0.021], [0.082, 1.126, 0.034], [0.064, 1.104, 0.042], [0.037, 1.092, 0.046], [0.011, 1.095, 0.041], [-0.012, 1.106, 0.031]]
/** Duodenum melengkung seperti huruf C mengelilingi kepala pankreas. */
export const DUODENUM: V3[] = [[-0.014, 1.098, 0.032], [-0.034, 1.092, 0.022], [-0.048, 1.072, 0.012], [-0.046, 1.045, 0.01], [-0.026, 1.034, 0.012], [0.0, 1.036, 0.012], [0.02, 1.046, 0.014]]

export function smallIntestine(): V3[] {
  const pts: V3[] = [[0.02, 1.046, 0.014], [0.05, 1.04, 0.03]]
  const rows = 7
  for (let r = 0; r < rows; r++) {
    const y = 1.032 - r * 0.0142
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

// usus besar: sekum, kolon naik, kolon melintang, kolon turun, lalu kolon sigmoid berbentuk S di panggul kiri bawah dan rektum
export const COLON: V3[] = [
  [-0.08, 0.95, 0.03], [-0.09, 0.99, 0.032], [-0.092, 1.035, 0.03], [-0.084, 1.058, 0.045], [-0.05, 1.044, 0.072],
  [0.0, 1.036, 0.078], [0.05, 1.046, 0.072], [0.088, 1.08, 0.035], [0.1, 1.04, 0.018], [0.097, 0.99, 0.018],
]
export const SIGMOID: V3[] = [
  [0.097, 0.99, 0.018], [0.094, 0.95, 0.024], [0.083, 0.918, 0.042], [0.062, 0.904, 0.056], [0.043, 0.911, 0.056],
  [0.034, 0.928, 0.036], [0.02, 0.925, -0.02], [0.006, 0.9, -0.032],
]
export const RECTUM: V3[] = [[0.006, 0.9, -0.032], [0.0, 0.88, -0.036], [0.0, 0.855, -0.035]]
export const LARGE_INTESTINE: V3[] = [...COLON, ...SIGMOID.slice(1), ...RECTUM.slice(1)]

export { DIGEST_STAGES } from '../data/digest.ts'
