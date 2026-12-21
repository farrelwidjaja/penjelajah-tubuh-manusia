// Seluruh bagian model tubuh dibuat di sini sebagai daftar mesh.
import * as THREE from 'three'
import { taperTube, blob, limb, lathe, merge, moved, type V3, rng } from './geo.ts'
import { J, L, SPINE, bloodPaths, nervePaths, ESOPHAGUS, STOMACH, DUODENUM, smallIntestine, LARGE_INTESTINE } from './anatomy.ts'
import { mat, textures } from './materials.ts'

export type Part = {
  key: string
  geo: THREE.BufferGeometry
  mat: THREE.MeshStandardMaterial
  /** Grup animasi: bagian dengan grup yang sama diberi poros bersama. */
  anim?: 'jantung' | 'paru-kiri' | 'paru-kanan' | 'diafragma' | 'rusuk'
  pivot?: V3
  order?: number
}

const C = {
  kulit: '#d7a184',
  otot: '#b8433c',
  ototGelap: '#8e2f2c',
  tendon: '#e9dcc8',
  tulang: '#eadfc8',
  otak: '#e7b2b0',
  jantung: '#a3262c',
  paru: '#e39a9a',
  hati: '#7d2e26',
  lambung: '#df9f8c',
  usus: '#e8a99a',
  ususBesar: '#d49480',
  ginjal: '#8f3a2f',
  kandung: '#e6c27a',
  limpa: '#6e2a45',
  pankreas: '#e9c08f',
  tiroid: '#c9605f',
  diafragma: '#b64a43',
  arteri: '#d32f2f',
  vena: '#3b63c9',
  saraf: '#f2c94c',
  kerongkongan: '#d88b7c',
  mataPutih: '#f4f1ea',
  iris: '#4a6b8a',
  pupil: '#0a0a0a',
}

let _parts: Part[] | null = null
export function bodyParts(): Part[] {
  if (_parts) return _parts
  const tx = textures()
  const parts: Part[] = []
  const add = (key: string, geo: THREE.BufferGeometry, m: THREE.MeshStandardMaterial, extra: Partial<Part> = {}) => parts.push({ key, geo, mat: m, ...extra })

  // ================= KULIT =================
  const mKulit = mat('kulit', C.kulit, 'kulit', { organ: 'kulit', map: tx.kulit, roughness: 0.75 })
  const skin: THREE.BufferGeometry[] = []
  const eyeDirs = [new THREE.Vector3(0.36, -0.06, 0.93).normalize(), new THREE.Vector3(-0.36, -0.06, 0.93).normalize()]
  skin.push(moved(blob([0.078, 0.108, 0.098], (n) => {
    let d = 0
    if (n.y < -0.15) d -= 0.022 * Math.min(1, (-n.y - 0.15) * 1.6) * Math.abs(n.x) // rahang menyempit
    if (n.z > 0.5 && Math.abs(n.x) < 0.12 && n.y > -0.35 && n.y < 0.05) d += 0.018 * (1 - Math.abs(n.x) / 0.12) * (n.y > -0.3 ? 1 : 0.3) // hidung
    for (const e of eyeDirs) { const k = n.dot(e); if (k > 0.985) d -= 0.014 * (k - 0.985) / 0.015 } // rongga mata
    if (n.y > 0.2 && n.z < 0) d += 0.006 // belakang kepala
    return d
  }, 36, 28), J.head))
  for (const s of [1, -1] as const) skin.push(moved(blob([0.012, 0.026, 0.016]), [s * 0.078, 1.64, -0.005]))
  skin.push(limb([0, 1.44, -0.008], [0, 1.585, -0.002], 0.054, 0.05, 0, 6, 20))
  skin.push(lathe([[0.0, 0.83], [0.11, 0.835], [0.158, 0.87], [0.168, 0.93], [0.155, 1.0], [0.142, 1.06], [0.142, 1.12], [0.153, 1.2], [0.166, 1.28], [0.176, 1.35], [0.172, 1.41], [0.13, 1.46], [0.06, 1.48], [0.0, 1.49]], 0.62, 40))
  for (const s of [1, -1] as const) {
    skin.push(moved(blob([0.062, 0.058, 0.058]), L([0.17, 1.42, -0.008], s)))
    skin.push(limb(L(J.shoulderL, s), L(J.elbowL, s), 0.05, 0.04, 0.006))
    skin.push(moved(new THREE.SphereGeometry(0.04, 16, 12), L(J.elbowL, s)))
    skin.push(limb(L(J.elbowL, s), L(J.wristL, s), 0.04, 0.027, 0.006))
    skin.push(moved(blob([0.018, 0.05, 0.034]), L(J.handL, s), [0.05, 0, s * 0.18]))
    skin.push(moved(blob([0.009, 0.026, 0.01]), L([0.322, 0.83, 0.06], s), [0.6, 0, s * 0.3]))
    skin.push(limb(L([0.088, 0.93, 0.0], s), L(J.kneeL, s), 0.088, 0.054, 0.006))
    skin.push(moved(new THREE.SphereGeometry(0.054, 16, 12), L(J.kneeL, s)))
    skin.push(limb(L(J.kneeL, s), L(J.ankleL, s), 0.052, 0.033, 0.012))
    skin.push(moved(blob([0.04, 0.03, 0.12], (n) => (n.y < -0.3 ? -0.01 : 0)), L([0.105, 0.035, 0.045], s)))
  }
  add('kulit', merge(skin), mKulit, { order: 6 })

  // ================= OTOT =================
  const mOtot = mat('otot', C.otot, 'otot', { part: 'otot', map: tx.otot, roughness: 0.55 })
  const muscles: THREE.BufferGeometry[] = []
  muscles.push(moved(blob([0.07, 0.098, 0.088], (n) => (n.y < -0.15 ? -0.02 * Math.min(1, -n.y) * Math.abs(n.x) : 0)), [0, 1.645, 0.0]))
  muscles.push(limb([0, 1.44, -0.01], [0, 1.58, -0.005], 0.049, 0.045, 0, 6, 18))
  muscles.push(lathe([[0.0, 0.84], [0.1, 0.845], [0.148, 0.88], [0.156, 0.93], [0.144, 1.0], [0.132, 1.06], [0.132, 1.12], [0.143, 1.2], [0.156, 1.28], [0.165, 1.35], [0.16, 1.41], [0.12, 1.455], [0.055, 1.475], [0.0, 1.48]], 0.6, 40))
  for (const s of [1, -1] as const) {
    muscles.push(moved(blob([0.058, 0.055, 0.054]), L([0.168, 1.415, -0.008], s))) // deltoid
    muscles.push(moved(blob([0.068, 0.05, 0.02]), L([0.07, 1.36, 0.072], s), [0.15, 0, s * -0.2])) // dada
    muscles.push(limb(L(J.shoulderL, s), L(J.elbowL, s), 0.044, 0.035, 0.004))
    muscles.push(limb(L(J.elbowL, s), L(J.wristL, s), 0.036, 0.022, 0.008))
    muscles.push(moved(blob([0.016, 0.045, 0.03]), L(J.handL, s), [0.05, 0, s * 0.18]))
    muscles.push(limb(L([0.088, 0.93, 0.0], s), L(J.kneeL, s), 0.08, 0.048, 0.012))
    muscles.push(limb(L(J.kneeL, s), L(J.ankleL, s), 0.046, 0.026, 0.016))
    muscles.push(moved(blob([0.036, 0.026, 0.11]), L([0.105, 0.035, 0.045], s)))
  }
  for (let i = 0; i < 3; i++) for (const s of [1, -1] as const) muscles.push(moved(blob([0.026, 0.022, 0.012]), [s * 0.03, 1.2 - i * 0.052, 0.072 - i * 0.002]))
  add('otot', merge(muscles), mOtot, { order: 5 })

  const mBisep = mat('bisep', '#de5a4c', 'otot', { organ: 'bisep', map: tx.otot, roughness: 0.5 })
  const bis: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    bis.push(taperTube([L([0.19, 1.39, 0.02], s), L([0.207, 1.33, 0.04], s), L([0.228, 1.25, 0.042], s), L([0.252, 1.17, 0.022], s)], (t) => 0.008 + 0.027 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8, 24, 14))
  }
  add('bisep', merge(bis), mBisep, { order: 5 })
  const mTendon = mat('tendon', C.tendon, 'otot', { part: 'otot', roughness: 0.4 })
  const tend: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) tend.push(taperTube([L([0.252, 1.17, 0.022], s), L([0.268, 1.13, 0.02], s)], () => 0.005, 6, 8))
  add('tendon', merge(tend), mTendon)

  // ================= TULANG =================
  const mTulang = mat('tulang', C.tulang, 'tulang', { part: 'tulang', map: tx.tulang, roughness: 0.5 })
  const mTengkorak = mat('tengkorak', C.tulang, 'tulang', { organ: 'tengkorak', map: tx.tulang, roughness: 0.45 })
  const mRongga = mat('tengkorak-rongga', '#3a2f28', 'tulang', { organ: 'tengkorak', roughness: 0.9 })
  const skull: THREE.BufferGeometry[] = []
  skull.push(moved(blob([0.072, 0.078, 0.09], (n) => (n.y < -0.3 && n.z < 0.3 ? -0.015 : 0)), [0, 1.668, -0.002]))
  skull.push(moved(blob([0.056, 0.048, 0.042], (n) => (n.y < -0.2 ? -0.01 * Math.abs(n.x) : 0)), [0, 1.61, 0.045]))
  skull.push(taperTube([[0.052, 1.6, -0.005], [0.05, 1.57, 0.03], [0.03, 1.555, 0.07], [0, 1.552, 0.082], [-0.03, 1.555, 0.07], [-0.05, 1.57, 0.03], [-0.052, 1.6, -0.005]], (t) => 0.01 + 0.004 * Math.sin(Math.PI * t), 30, 10))
  for (const s of [1, -1] as const) skull.push(moved(blob([0.01, 0.007, 0.024]), [s * 0.062, 1.622, 0.022], [0, s * 0.25, 0]))
  add('tengkorak', merge(skull), mTengkorak, { order: 4 })
  const holes: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) holes.push(moved(new THREE.CircleGeometry(0.016, 20), [s * 0.03, 1.638, 0.0855], [0, s * 0.3, 0]))
  holes.push(moved(new THREE.CircleGeometry(0.009, 12), [0, 1.605, 0.0875], [0, 0, 0], [0.8, 1.2, 1]))
  add('tengkorak-rongga', merge(holes), mRongga, { order: 4 })
  const teeth: THREE.BufferGeometry[] = []
  for (let i = 0; i < 10; i++) { const a = -0.9 + (i / 9) * 1.8; teeth.push(moved(new THREE.BoxGeometry(0.007, 0.01, 0.006), [Math.sin(a) * 0.038, 1.582, 0.04 + Math.cos(a) * 0.04], [0, a, 0])) }
  add('gigi', merge(teeth), mTengkorak)

  // tulang belakang
  const mSpine = mat('tulang-belakang', '#e4d6bb', 'tulang', { organ: 'tulang-belakang', map: tx.tulang, roughness: 0.45 })
  const spineCurve = new THREE.CatmullRomCurve3(SPINE.map((p) => new THREE.Vector3(...p)))
  const vert: THREE.BufferGeometry[] = []
  const N = 24
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / (N + 1.5)
    const p = spineCurve.getPointAt(t)
    const tan = spineCurve.getTangentAt(t)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan)
    const r = i < 7 ? 0.011 : i < 19 ? 0.014 : 0.018
    const body = new THREE.CylinderGeometry(r, r, 0.6 * (0.58 / N), 14)
    body.applyQuaternion(q); body.translate(p.x, p.y, p.z)
    vert.push(body)
    const spin = new THREE.BoxGeometry(0.008, 0.008, 0.026)
    spin.rotateX(i < 7 ? 0.1 : i < 19 ? 0.6 : 0.2)
    spin.translate(p.x, p.y - 0.004, p.z - r - 0.012)
    vert.push(spin)
    const trans = new THREE.BoxGeometry(0.05 * (i < 19 ? 0.8 : 1), 0.006, 0.008)
    trans.translate(p.x, p.y, p.z - r - 0.004)
    vert.push(trans)
  }
  vert.push(moved(blob([0.045, 0.05, 0.018], (n) => (n.y < 0 ? -0.02 * -n.y : 0)), [0, 0.93, -0.055], [-0.35, 0, 0]))
  vert.push(moved(new THREE.ConeGeometry(0.012, 0.03, 10), [0, 0.885, -0.065], [Math.PI - 0.4, 0, 0]))
  add('tulang-belakang', merge(vert), mSpine, { order: 4 })

  // tulang rusuk
  const mRusuk = mat('rusuk', '#eadcc0', 'tulang', { organ: 'rusuk', map: tx.tulang, roughness: 0.45 })
  const ribs: THREE.BufferGeometry[] = []
  const widths = [0.07, 0.095, 0.112, 0.124, 0.132, 0.137, 0.139, 0.138, 0.134, 0.128, 0.118, 0.104]
  for (let i = 0; i < 12; i++) {
    const y = 1.425 - i * 0.022
    const w = widths[i]
    for (const s of [1, -1] as const) {
      const pts: V3[] = [[s * 0.02, y, -0.078], [s * w * 0.72, y - 0.006, -0.09], [s * w, y - 0.03, -0.025], [s * w * 0.9, y - 0.058, 0.045]]
      if (i < 7) pts.push([s * w * 0.55, y - 0.075 - i * 0.004, 0.085], [s * 0.022, y - 0.075 - i * 0.012, 0.098])
      else if (i < 10) pts.push([s * w * 0.6, y - 0.08, 0.08], [s * (0.05 + (i - 7) * 0.01), 1.2 - (i - 7) * 0.006, 0.09])
      else pts.push([s * w * 0.8, y - 0.07, 0.07])
      ribs.push(taperTube(pts, (t) => 0.0055 - 0.0015 * t, 36, 7))
    }
  }
  ribs.push(moved(new THREE.BoxGeometry(0.028, 0.16, 0.011), [0, 1.33, 0.1]))
  ribs.push(moved(new THREE.ConeGeometry(0.01, 0.03, 8), [0, 1.235, 0.098], [Math.PI, 0, 0]))
  add('rusuk', merge(ribs), mRusuk, { order: 4, anim: 'rusuk', pivot: [0, 1.3, 0] })

  // femur
  const mFemur = mat('femur', '#ecdfc4', 'tulang', { organ: 'femur', map: tx.tulang, roughness: 0.42 })
  const fem: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    fem.push(moved(new THREE.SphereGeometry(0.021, 16, 12), L([0.074, 0.905, 0.0], s)))
    fem.push(taperTube([L([0.074, 0.905, 0.0], s), L([0.1, 0.885, 0.0], s), L([0.118, 0.87, 0.0], s)], () => 0.011, 8, 10))
    fem.push(moved(blob([0.016, 0.022, 0.016]), L([0.122, 0.875, -0.004], s)))
    fem.push(taperTube([L([0.117, 0.86, 0.0], s), L([0.108, 0.7, 0.012], s), L([0.099, 0.545, 0.004], s)], (t) => 0.0125 + 0.003 * t, 20, 12))
    fem.push(moved(blob([0.026, 0.02, 0.024], (n) => (n.y < -0.5 && Math.abs(n.x) < 0.2 ? -0.006 : 0)), L([0.099, 0.522, 0.0], s)))
  }
  add('femur', merge(fem), mFemur, { order: 4 })

  const other: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    other.push(taperTube([L([0.02, 1.452, 0.082], s), L([0.08, 1.462, 0.07], s), L([0.16, 1.455, 0.0], s)], () => 0.0058, 16, 8)) // selangka
    other.push(moved(blob([0.05, 0.065, 0.01], (n) => (n.y < -0.4 ? -0.02 * Math.abs(n.x) : 0)), L([0.11, 1.37, -0.088], s), [0.12, s * 0.35, 0])) // belikat
    other.push(moved(new THREE.SphereGeometry(0.02, 12, 10), L([0.175, 1.42, -0.01], s)))
    other.push(taperTube([L([0.178, 1.41, -0.01], s), L([0.222, 1.28, -0.015], s), L([0.258, 1.16, -0.02], s)], () => 0.0095, 14, 10)) // lengan atas
    other.push(taperTube([L([0.262, 1.145, -0.022], s), L([0.29, 1.02, -0.002], s), L([0.312, 0.905, 0.012], s)], () => 0.006, 14, 8))
    other.push(taperTube([L([0.27, 1.14, -0.008], s), L([0.302, 1.02, 0.01], s), L([0.326, 0.905, 0.03], s)], () => 0.006, 14, 8))
    other.push(moved(blob([0.012, 0.04, 0.026]), L([0.334, 0.835, 0.028], s), [0.05, 0, s * 0.18]))
    other.push(moved(new THREE.SphereGeometry(0.013, 10, 8), L([0.1, 0.51, 0.03], s), [0, 0, 0], [1, 1.2, 0.6])) // tempurung lutut
    other.push(taperTube([L([0.096, 0.49, 0.004], s), L([0.1, 0.3, -0.005], s), L([0.101, 0.095, -0.012], s)], (t) => 0.012 - 0.003 * t, 16, 10)) // tulang kering
    other.push(taperTube([L([0.122, 0.48, -0.01], s), L([0.123, 0.3, -0.015], s), L([0.122, 0.09, -0.02], s)], () => 0.005, 14, 6))
    other.push(moved(blob([0.03, 0.017, 0.095]), L([0.105, 0.04, 0.04], s)))
    // panggul
    other.push(moved(blob([0.055, 0.06, 0.016], (n) => (n.y < -0.3 ? -0.025 * -n.y : 0)), L([0.085, 0.975, -0.012], s), [0.25, s * 0.55, s * -0.2]))
    other.push(taperTube([L([0.03, 0.895, 0.05], s), L([0.07, 0.885, 0.045], s), L([0.085, 0.905, 0.0], s), L([0.06, 0.9, -0.04], s)], () => 0.008, 16, 8))
  }
  add('tulang-lain', merge(other), mTulang, { order: 4 })

  // ================= ORGAN =================
  const tO = textures().organ
  // otak
  const mOtak = mat('otak', C.otak, 'organ', { organ: 'otak', roughness: 0.55, map: tO })
  const br: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    br.push(moved(blob([0.031, 0.05, 0.074], (n) => 0.0016 * Math.sin(n.x * 46 + n.y * 31) * Math.sin(n.y * 43 - n.z * 37) + 0.0009 * Math.sin(n.z * 71 + n.x * 23) - (n.x * s < -0.6 ? 0.002 : 0), 48, 36), [s * 0.0325, 1.678, -0.004]))
  }
  br.push(moved(blob([0.048, 0.024, 0.03], (n) => 0.0015 * Math.sin(n.y * 60)), [0, 1.617, -0.05]))
  br.push(taperTube([[0, 1.64, -0.025], [0, 1.6, -0.03], [0, 1.575, -0.032]], () => 0.011, 8, 10))
  add('otak', merge(br), mOtak)

  // mata
  const mMata = mat('mata', C.mataPutih, 'organ', { organ: 'mata', roughness: 0.25 })
  const mIris = mat('mata-iris', C.iris, 'organ', { organ: 'mata', roughness: 0.3 })
  const mPupil = mat('mata-pupil', C.pupil, 'organ', { organ: 'mata', roughness: 0.2 })
  const eyes: THREE.BufferGeometry[] = [], iris: THREE.BufferGeometry[] = [], pupil: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    eyes.push(moved(new THREE.SphereGeometry(0.012, 20, 14), [s * 0.032, 1.638, 0.078]))
    iris.push(moved(new THREE.CircleGeometry(0.0056, 20), [s * 0.032, 1.638, 0.0902]))
    pupil.push(moved(new THREE.CircleGeometry(0.0024, 14), [s * 0.032, 1.638, 0.0905]))
  }
  add('mata', merge(eyes), mMata); add('mata-iris', merge(iris), mIris); add('mata-pupil', merge(pupil), mPupil)

  // tiroid
  const mTiroid = mat('tiroid', C.tiroid, 'organ', { organ: 'tiroid', roughness: 0.5 })
  add('tiroid', merge([moved(blob([0.009, 0.017, 0.008]), [0.012, 1.475, 0.036], [0, 0, -0.15]), moved(blob([0.009, 0.017, 0.008]), [-0.012, 1.475, 0.036], [0, 0, 0.15]), moved(blob([0.01, 0.005, 0.005]), [0, 1.468, 0.042])]), mTiroid)

  // paru-paru (dengan trakea dan bronkus)
  const mParu = mat('paru', C.paru, 'organ', { organ: 'paru', roughness: 0.7, map: tO })
  for (const s of [1, -1] as const) {
    const rx = s === 1 ? 0.054 : 0.061
    const g = blob([rx, 0.112, 0.068], (n) => {
      let d = 0
      if (n.x * s < -0.2) d -= 0.018 * Math.min(1, (-n.x * s - 0.2) * 2) // sisi dalam rata
      if (s === 1 && n.x < -0.1 && n.z > 0.2 && n.y < 0.1) d -= 0.016 // takik jantung
      if (n.y < -0.55) d -= 0.03 * (-n.y - 0.55) // dasar cekung
      if (n.y > 0.75) d -= 0.01
      return d
    }, 32, 24)
    const c: V3 = [s * 0.079, 1.31, 0.0]
    add(`paru-${s}`, g, mParu, { anim: s === 1 ? 'paru-kiri' : 'paru-kanan', pivot: c })
  }
  const trach: THREE.BufferGeometry[] = [taperTube([[0, 1.575, 0.03], [0, 1.47, 0.028], [0, 1.39, 0.02]], () => 0.0085, 16, 10)]
  for (const s of [1, -1] as const) trach.push(taperTube([[0, 1.39, 0.02], [s * 0.03, 1.36, 0.012], [s * 0.055, 1.34, 0.005]], (t) => 0.006 - 0.002 * t, 10, 8))
  for (let i = 0; i < 8; i++) trach.push(moved(new THREE.TorusGeometry(0.0092, 0.0015, 6, 16), [0, 1.565 - i * 0.022, 0.029], [Math.PI / 2, 0, 0]))
  add('trakea', merge(trach), mat('trakea', '#e6c3b8', 'organ', { organ: 'paru', roughness: 0.5 }))

  // jantung
  const mJantung = mat('jantung', C.jantung, 'organ', { organ: 'jantung', roughness: 0.42, map: tO })
  const heart: THREE.BufferGeometry[] = []
  heart.push(moved(blob([0.048, 0.06, 0.042], (n) => {
    let d = 0
    if (n.y < 0) d -= 0.028 * (-n.y) ** 1.6 * (1 - Math.abs(n.y)) // ujung meruncing
    if (n.y < -0.85) d -= 0.01
    if (n.y > 0.5) d -= 0.006
    return d
  }), [0, 0, 0], [0.35, 0, -0.55]))
  heart.push(taperTube([[-0.005, 0.03, 0.0], [-0.008, 0.07, -0.004], [0.004, 0.09, -0.012], [0.02, 0.075, -0.035]], () => 0.011, 20, 12)) // pangkal aorta
  heart.push(taperTube([[0.006, 0.025, 0.02], [0.012, 0.06, 0.022], [0.025, 0.07, 0.012]], () => 0.009, 12, 10))
  add('jantung', merge(heart), mJantung, { anim: 'jantung', pivot: [0.02, 1.3, 0.035] })
  add('jantung-vena', taperTube([[-0.036, -0.02, -0.01], [-0.04, 0.03, -0.012], [-0.036, 0.09, -0.01]], () => 0.0085, 16, 10), mat('jantung-vena', C.vena, 'organ', { organ: 'jantung', roughness: 0.4 }), { anim: 'jantung', pivot: [0.02, 1.3, 0.035] })

  // diafragma
  const mDia = mat('diafragma', C.diafragma, 'organ', { organ: 'diafragma', roughness: 0.6, side: THREE.DoubleSide, map: textures().otot })
  const dome = new THREE.SphereGeometry(1, 36, 10, 0, Math.PI * 2, 0, 1.15)
  dome.scale(0.15, 0.058, 0.095)
  add('diafragma', dome, mDia, { anim: 'diafragma', pivot: [0, 1.157, -0.005] })

  // hati
  const mHati = mat('hati', C.hati, 'organ', { organ: 'hati', roughness: 0.38, map: tO })
  add('hati', moved(blob([0.1, 0.052, 0.07], (n) => {
    let d = 0
    if (n.x > 0) d -= 0.045 * n.x ** 1.4 // menipis ke kiri
    if (n.y < -0.3) d -= 0.012
    if (n.y > 0.4) d += 0.006
    return d
  }), [-0.05, 1.145, 0.02], [0.1, 0, 0.12]), mHati)

  // kerongkongan
  add('kerongkongan', taperTube(ESOPHAGUS.slice(1), () => 0.0065, 40, 10), mat('kerongkongan', C.kerongkongan, 'organ', { part: 'kerongkongan', roughness: 0.5 }))

  // lambung
  const mLambung = mat('lambung', C.lambung, 'organ', { organ: 'lambung', roughness: 0.5, map: tO })
  add('lambung', taperTube(STOMACH, (t) => {
    const k = [0.016, 0.034, 0.04, 0.036, 0.026, 0.015, 0.011]
    const x = t * (k.length - 1); const i = Math.floor(x); const f = x - i
    return k[i] + (k[Math.min(k.length - 1, i + 1)] - k[i]) * f
  }, 48, 18), mLambung)

  // pankreas
  const rp = rng(11)
  const bumps = Array.from({ length: 40 }, () => rp())
  add('pankreas', taperTube([[-0.028, 1.07, 0.0], [0.0, 1.088, -0.012], [0.04, 1.098, -0.024], [0.075, 1.105, -0.032], [0.1, 1.112, -0.038]], (t) => (0.017 - 0.009 * t) * (1 + 0.12 * bumps[Math.floor(t * 39)]), 40, 12), mat('pankreas', C.pankreas, 'organ', { organ: 'pankreas', roughness: 0.7 }))

  // limpa
  add('limpa', moved(blob([0.022, 0.05, 0.035], (n) => (n.x < -0.3 ? -0.01 : 0)), [0.112, 1.15, -0.045], [0.3, -0.5, 0.2]), mat('limpa', C.limpa, 'organ', { organ: 'limpa', roughness: 0.4, map: tO }))

  // ginjal dan ureter
  const mGinjal = mat('ginjal', C.ginjal, 'organ', { organ: 'ginjal', roughness: 0.4, map: tO })
  const kid: THREE.BufferGeometry[] = []
  const ure: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    const y = s === 1 ? 1.085 : 1.068
    kid.push(moved(blob([0.026, 0.052, 0.02], (n) => (n.x * s < -0.55 && Math.abs(n.y) < 0.4 ? -0.012 : 0)), [s * 0.066, y, -0.062], [0, s * 0.3, s * 0.18]))
    ure.push(taperTube([[s * 0.048, y - 0.01, -0.055], [s * 0.042, 1.0, -0.04], [s * 0.035, 0.94, -0.01], [s * 0.02, 0.895, 0.02]], () => 0.0025, 24, 6))
  }
  add('ginjal', merge(kid), mGinjal)
  add('ureter', merge(ure), mat('ureter', '#e3c48c', 'organ', { part: 'ureter', roughness: 0.5 }))
  add('adrenal', merge([1, -1].map((s) => moved(new THREE.ConeGeometry(0.012, 0.02, 10), [s * 0.064, s === 1 ? 1.145 : 1.128, -0.06]))), mat('adrenal', '#d5a35a', 'organ', { part: 'endokrin', roughness: 0.6 }))

  // usus halus
  const mUsus = mat('usus-halus', C.usus, 'organ', { organ: 'usus-halus', roughness: 0.55, map: tO })
  add('duodenum', taperTube(DUODENUM, () => 0.01, 30, 10), mUsus)
  add('usus-halus', taperTube(smallIntestine(), () => 0.0105, 420, 10), mUsus)

  // usus besar
  const mUB = mat('usus-besar', C.ususBesar, 'organ', { organ: 'usus-besar', roughness: 0.55, map: tO })
  add('usus-besar', taperTube(LARGE_INTESTINE, (t) => (t > 0.9 ? 0.017 : 0.02) * (1 + 0.14 * Math.abs(Math.sin(t * 90))), 260, 14), mUB)
  add('usus-buntu', taperTube([[-0.08, 0.95, 0.03], [-0.07, 0.93, 0.035], [-0.068, 0.915, 0.03]], (t) => 0.005 - 0.002 * t, 10, 8), mUB)

  // kandung kemih
  add('kandung-kemih', moved(blob([0.034, 0.03, 0.03], (n) => (n.y > 0.6 ? -0.008 : 0)), [0, 0.885, 0.035]), mat('kandung-kemih', C.kandung, 'organ', { organ: 'kandung-kemih', roughness: 0.35 }))

  // ================= PEMBULUH DARAH =================
  const mArteri = mat('arteri', C.arteri, 'pembuluh', { part: 'pembuluh', roughness: 0.35, emissive: '#3a0000' })
  const mVena = mat('vena', C.vena, 'pembuluh', { part: 'pembuluh', roughness: 0.35, emissive: '#00103a' })
  const art: THREE.BufferGeometry[] = []
  const ven: THREE.BufferGeometry[] = []
  for (const p of bloodPaths()) (p.kind === 'arteri' ? art : ven).push(taperTube(p.pts, () => p.r, Math.max(12, p.pts.length * 8), 8))
  add('arteri', merge(art), mArteri, { order: 2 })
  add('vena', merge(ven), mVena, { order: 2 })

  // ================= SARAF =================
  const mSaraf = mat('saraf', C.saraf, 'saraf', { part: 'saraf', roughness: 0.4, emissive: '#3a2a00' })
  const nv: THREE.BufferGeometry[] = []
  for (const p of nervePaths()) nv.push(taperTube(p.pts, () => p.r, Math.max(10, p.pts.length * 8), 6))
  add('saraf', merge(nv), mSaraf, { order: 1 })

  _parts = parts
  return parts
}

export const COLORS = C
