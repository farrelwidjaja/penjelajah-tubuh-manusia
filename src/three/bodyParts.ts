// Seluruh bagian model tubuh dibuat di sini sebagai daftar mesh.
import * as THREE from 'three'
import { taperTube, blob, limb, lathe, merge, moved, splitBy, type V3, rng } from './geo.ts'
import { J, L, SPINE, EYE, KIDNEY_Y, LYMPH_PATHS, LYMPH_NODES, bloodPaths, nervePaths, ESOPHAGUS, STOMACH, DUODENUM, smallIntestine, LARGE_INTESTINE } from './anatomy.ts'
import { mat, textures } from './materials.ts'
import { handFlesh, handBone, footFlesh, footBone, pelvis, FEMUR_HEAD } from './extremities.ts'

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
/** Hasil yang sudah jadi (bila ada), supaya tidak dibangun ulang. */
export const builtParts = () => _parts
export type Stage = { teks: string; parts: Part[] }
export const STAGE_COUNT = 5
/** Semua bagian sekaligus (dipakai alat uji dan perender pemeriksa). */
export function bodyParts(): Part[] {
  if (_parts) return _parts
  const g = bodyPartStages()
  let r = g.next()
  while (!r.done) r = g.next()
  return r.value
}
/** Membangun model bertahap: kulit dulu, lalu otot, tulang, organ, pembuluh dan saraf. Setiap tahap bisa langsung digambar. */
export function* bodyPartStages(): Generator<Stage, Part[]> {
  if (_parts) return _parts
  const tx = textures()
  const parts: Part[] = []
  const add = (key: string, geo: THREE.BufferGeometry, m: THREE.MeshStandardMaterial, extra: Partial<Part> = {}) => parts.push({ key, geo, mat: m, ...extra })
  const sides = (f: (s: 1 | -1) => THREE.BufferGeometry[]) => merge([...f(1), ...f(-1)])

  // ================= KULIT =================
  const mKulit = mat('kulit', C.kulit, 'kulit', { organ: 'kulit', map: tx.kulit, roughness: 0.75, sex: 'l' })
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
  for (const s of [1, -1] as const) {
    skin.push(moved(blob([0.062, 0.058, 0.058]), L([0.17, 1.42, -0.008], s)))
    skin.push(limb(L(J.shoulderL, s), L(J.elbowL, s), 0.05, 0.04, 0.006))
    skin.push(moved(new THREE.SphereGeometry(0.04, 16, 12), L(J.elbowL, s)))
    skin.push(limb(L(J.elbowL, s), L(J.wristL, s), 0.04, 0.027, 0.006))
    skin.push(limb(L([0.088, 0.93, 0.0], s), L(J.kneeL, s), 0.088, 0.054, 0.006))
    skin.push(moved(new THREE.SphereGeometry(0.054, 16, 12), L(J.kneeL, s)))
    skin.push(limb(L(J.kneeL, s), L(J.ankleL, s), 0.052, 0.033, 0.012))
  }
  skin.push(...handFlesh(1, 0.0088), ...footFlesh(1))
  // badan laki-laki: bahu dan dada lebih lebar, pinggul lebih ramping, jakun menonjol di leher
  add('kulit', merge([...skin,
    lathe([[0.0, 0.83], [0.11, 0.835], [0.158, 0.87], [0.168, 0.93], [0.155, 1.0], [0.142, 1.06], [0.142, 1.12], [0.153, 1.2], [0.166, 1.28], [0.176, 1.35], [0.172, 1.41], [0.13, 1.46], [0.06, 1.48], [0.0, 1.49]], 0.62, 40),
    moved(blob([0.0085, 0.012, 0.008]), [0, 1.505, 0.047]),
  ]), mKulit, { order: 6 })
  // badan perempuan: pinggang lebih ramping, pinggul lebih lebar, dan payudara
  const mKulitP = mat('kulit-p', C.kulit, 'kulit', { organ: 'kulit', map: tx.kulit, roughness: 0.75, sex: 'p' })
  add('kulit-p', merge([...skin,
    lathe([[0.0, 0.83], [0.116, 0.835], [0.168, 0.87], [0.178, 0.93], [0.166, 1.0], [0.139, 1.06], [0.133, 1.12], [0.145, 1.2], [0.157, 1.28], [0.165, 1.35], [0.163, 1.41], [0.125, 1.46], [0.058, 1.48], [0.0, 1.49]], 0.62, 40),
    ...([1, -1] as const).map((s) => moved(blob([0.056, 0.05, 0.04], (n) => (n.y > 0.1 ? -0.016 * (n.y - 0.1) : 0) + (n.z < -0.2 ? -0.01 : 0)), [s * 0.064, 1.295, 0.072])),
  ]), mKulitP, { order: 6 })

  yield { teks: 'Menyusun otot', parts }
  // ================= OTOT =================
  const mOtot = mat('otot', C.otot, 'otot', { part: 'otot', map: tx.otot, roughness: 0.55, sex: 'l' })
  const muscles: THREE.BufferGeometry[] = []
  muscles.push(moved(blob([0.07, 0.098, 0.088], (n) => (n.y < -0.15 ? -0.02 * Math.min(1, -n.y) * Math.abs(n.x) : 0)), [0, 1.645, 0.0]))
  muscles.push(limb([0, 1.44, -0.01], [0, 1.58, -0.005], 0.049, 0.045, 0, 6, 18))
  for (const s of [1, -1] as const) {
    muscles.push(limb(L(J.shoulderL, s), L(J.elbowL, s), 0.044, 0.035, 0.004))
    muscles.push(limb(L(J.elbowL, s), L(J.wristL, s), 0.036, 0.022, 0.008))
    muscles.push(moved(new THREE.SphereGeometry(0.035, 14, 10), L(J.elbowL, s)))
    muscles.push(moved(new THREE.SphereGeometry(0.047, 14, 10), L(J.kneeL, s)))
    muscles.push(limb(L([0.088, 0.93, 0.0], s), L(J.kneeL, s), 0.08, 0.048, 0.012))
    muscles.push(limb(L(J.kneeL, s), L(J.ankleL, s), 0.046, 0.026, 0.016))
  }
  muscles.push(...handFlesh(0.9, 0.0079), ...footFlesh(0.9))
  add('otot', merge([...muscles, lathe([[0.0, 0.84], [0.1, 0.845], [0.148, 0.88], [0.156, 0.93], [0.144, 1.0], [0.132, 1.06], [0.132, 1.12], [0.143, 1.2], [0.156, 1.28], [0.165, 1.35], [0.16, 1.41], [0.12, 1.455], [0.055, 1.475], [0.0, 1.48]], 0.6, 40)]), mOtot, { order: 5 })
  add('otot-p', merge([...muscles, lathe([[0.0, 0.84], [0.106, 0.845], [0.158, 0.88], [0.166, 0.93], [0.154, 1.0], [0.129, 1.06], [0.124, 1.12], [0.136, 1.2], [0.148, 1.28], [0.155, 1.35], [0.152, 1.41], [0.115, 1.455], [0.052, 1.475], [0.0, 1.48]], 0.6, 40)]), mat('otot-p', C.otot, 'otot', { part: 'otot', map: tx.otot, roughness: 0.55, sex: 'p' }), { order: 5 })

  // otot utama yang bisa diklik, menempel di atas lapisan otot dasar
  const musc = (id: string, color: string) => mat(id, color, 'otot', { organ: id, map: tx.otot, roughness: 0.5 })
  const belly = (pts: V3[], r: number) => taperTube(pts, (t) => 0.006 + r * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.8, 24, 14)
  add('deltoid', sides((s) => [moved(blob([0.058, 0.055, 0.054], (n) => (n.y < -0.3 ? -0.02 * (-n.y - 0.3) : 0)), L([0.168, 1.415, -0.008], s))]), musc('deltoid', '#c84e42'), { order: 5 })
  add('pektoralis', sides((s) => [moved(blob([0.068, 0.05, 0.02]), L([0.07, 1.36, 0.072], s), [0.15, 0, s * -0.2])]), musc('pektoralis', '#cf5246'), { order: 5 })
  add('otot-perut', merge(([0, 1, 2, 3] as const).flatMap((i) => ([1, -1] as const).map((s) => moved(blob([0.026, i === 3 ? 0.03 : 0.022, 0.012]), [s * 0.03, 1.2 - i * 0.052 - (i === 3 ? 0.012 : 0), 0.072 - i * 0.002])))), musc('otot-perut', '#c9483e'), { order: 5 })
  add('trisep', sides((s) => [belly([L([0.188, 1.39, -0.04], s), L([0.208, 1.32, -0.056], s), L([0.232, 1.24, -0.058], s), L([0.256, 1.17, -0.046], s)], 0.026)]), musc('trisep', '#c54a3f'), { order: 5 })
  add('latisimus', sides((s) => [moved(blob([0.072, 0.12, 0.016], (n) => (n.y > 0.5 ? -0.02 * (n.y - 0.5) : 0)), L([0.09, 1.24, -0.072], s), [0.05, s * 0.55, s * 0.18])]), musc('latisimus', '#b9443b'), { order: 5 })
  add('gluteus', sides((s) => [moved(blob([0.072, 0.07, 0.048]), L([0.075, 0.93, -0.062], s))]), musc('gluteus', '#c24a40'), { order: 5 })
  add('kuadrisep', sides((s) => [belly([L([0.09, 0.9, 0.03], s), L([0.096, 0.78, 0.048], s), L([0.1, 0.64, 0.045], s), L([0.099, 0.53, 0.032], s)], 0.04)]), musc('kuadrisep', '#cc5044'), { order: 5 })
  add('hamstring', sides((s) => [belly([L([0.086, 0.88, -0.035], s), L([0.094, 0.76, -0.05], s), L([0.098, 0.64, -0.046], s), L([0.098, 0.54, -0.032], s)], 0.036)]), musc('hamstring', '#b8463c'), { order: 5 })
  add('betis', sides((s) => [belly([L([0.1, 0.48, -0.03], s), L([0.1, 0.4, -0.048], s), L([0.1, 0.3, -0.04], s), L([0.101, 0.19, -0.022], s)], 0.03)]), musc('betis', '#c34b40'), { order: 5 })

  const mBisep = mat('bisep', '#de5a4c', 'otot', { organ: 'bisep', map: tx.otot, roughness: 0.5 })
  const bis: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    bis.push(taperTube([L([0.19, 1.39, 0.02], s), L([0.207, 1.33, 0.04], s), L([0.228, 1.25, 0.042], s), L([0.252, 1.17, 0.022], s)], (t) => 0.008 + 0.027 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8, 24, 14))
  }
  add('bisep', merge(bis), mBisep, { order: 5 })

  yield { teks: 'Menyusun tulang', parts }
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
  const vertGroups: THREE.BufferGeometry[][] = [[], [], []]
  const N = 24
  for (let i = 0; i < N; i++) {
    const t = ((i + 0.5) / N) * 0.985
    const p = spineCurve.getPointAt(t)
    const tan = spineCurve.getTangentAt(t)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan)
    const r = i < 7 ? 0.011 : i < 19 ? 0.014 : 0.018
    const body = new THREE.CylinderGeometry(r, r, 0.6 * (0.58 / N), 14)
    body.applyQuaternion(q); body.translate(p.x, p.y, p.z)
    const grp = vertGroups[i < 7 ? 0 : i < 19 ? 1 : 2]
    grp.push(body)
    const spin = new THREE.BoxGeometry(0.008, 0.008, 0.026)
    spin.rotateX(i < 7 ? 0.1 : i < 19 ? 0.6 : 0.2)
    spin.translate(p.x, p.y - 0.004, p.z - r - 0.012)
    grp.push(spin)
    const trans = new THREE.BoxGeometry(0.05 * (i < 19 ? 0.8 : 1), 0.006, 0.008)
    trans.translate(p.x, p.y, p.z - r - 0.004)
    grp.push(trans)
  }
  void vert; void mSpine
  // tiga kelompok ruas: leher (7), dada (12), pinggang (5)
  add('ruas-leher', merge(vertGroups[0]), mat('ruas-leher', '#e6d8bd', 'tulang', { organ: 'ruas-leher', map: tx.tulang, roughness: 0.45 }), { order: 4 })
  add('ruas-dada', merge(vertGroups[1]), mat('ruas-dada', '#e2d3b6', 'tulang', { organ: 'ruas-dada', map: tx.tulang, roughness: 0.45 }), { order: 4 })
  add('ruas-pinggang', merge(vertGroups[2]), mat('ruas-pinggang', '#ddcdae', 'tulang', { organ: 'ruas-pinggang', map: tx.tulang, roughness: 0.45 }), { order: 4 })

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
  // tulang dada: pegangan lebar di atas, badan meramping, ujung pedang di bawah
  const st = new THREE.Shape()
  st.moveTo(0, 0.083)
  st.bezierCurveTo(0.008, 0.083, 0.012, 0.09, 0.024, 0.087)
  st.lineTo(0.026, 0.068)
  st.bezierCurveTo(0.02, 0.058, 0.014, 0.05, 0.014, 0.044)
  st.lineTo(0.017, 0.0)
  st.lineTo(0.015, -0.06)
  st.bezierCurveTo(0.012, -0.072, 0.008, -0.076, 0.006, -0.078)
  st.lineTo(0.0, -0.1)
  st.lineTo(-0.006, -0.078)
  st.bezierCurveTo(-0.008, -0.076, -0.012, -0.072, -0.015, -0.06)
  st.lineTo(-0.017, 0.0)
  st.lineTo(-0.014, 0.044)
  st.bezierCurveTo(-0.014, 0.05, -0.02, 0.058, -0.026, 0.068)
  st.lineTo(-0.024, 0.087)
  st.bezierCurveTo(-0.012, 0.09, -0.008, 0.083, 0, 0.083)
  const sternum = new THREE.ExtrudeGeometry(st, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.0018, bevelSize: 0.0018, bevelSegments: 2, curveSegments: 6 })
  add('rusuk', merge(ribs), mRusuk, { order: 4, anim: 'rusuk', pivot: [0, 1.3, 0] })
  add('sternum', moved(sternum, [0, 1.335, 0.094], [-0.2, 0, 0]), mat('sternum', '#efe3cb', 'tulang', { organ: 'sternum', map: tx.tulang, roughness: 0.45 }), { order: 4, anim: 'rusuk', pivot: [0, 1.3, 0] })

  // femur
  const mFemur = mat('femur', '#ecdfc4', 'tulang', { organ: 'femur', map: tx.tulang, roughness: 0.42 })
  const fem: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    fem.push(moved(new THREE.SphereGeometry(0.021, 16, 12), L(FEMUR_HEAD, s)))
    fem.push(taperTube([L(FEMUR_HEAD, s), L([0.1, 0.888, 0.002], s), L([0.118, 0.87, 0.0], s)], (t) => 0.0105 + 0.002 * t, 8, 10))
    fem.push(moved(blob([0.016, 0.022, 0.016]), L([0.122, 0.875, -0.004], s)))
    fem.push(taperTube([L([0.117, 0.86, 0.0], s), L([0.108, 0.7, 0.012], s), L([0.099, 0.545, 0.004], s)], (t) => 0.0125 + 0.003 * t, 20, 12))
    fem.push(moved(blob([0.026, 0.02, 0.024], (n) => (n.y < -0.5 && Math.abs(n.x) < 0.2 ? -0.006 : 0)), L([0.099, 0.522, 0.0], s)))
  }
  add('femur', merge(fem), mFemur, { order: 4 })

  const other: THREE.BufferGeometry[] = []
  const bone = (id: string, color: string) => mat(id, color, 'tulang', { organ: id, map: tx.tulang, roughness: 0.45 })
  add('klavikula', sides((s) => [taperTube([L([0.02, 1.452, 0.082], s), L([0.08, 1.462, 0.07], s), L([0.16, 1.455, 0.0], s)], () => 0.0058, 16, 8)]), bone('klavikula', '#eee2c9'), { order: 4 })
  add('skapula', sides((s) => [moved(blob([0.05, 0.065, 0.01], (n) => (n.y < -0.4 ? -0.02 * Math.abs(n.x) : 0)), L([0.11, 1.37, -0.088], s), [0.12, s * 0.35, 0])]), bone('skapula', '#e7dabf'), { order: 4 })
  add('humerus', sides((s) => [moved(new THREE.SphereGeometry(0.02, 12, 10), L([0.175, 1.42, -0.01], s)), taperTube([L([0.178, 1.41, -0.01], s), L([0.222, 1.28, -0.015], s), L([0.258, 1.16, -0.02], s)], () => 0.0095, 14, 10), moved(blob([0.017, 0.012, 0.012]), L([0.26, 1.155, -0.018], s))]), bone('humerus', '#ecdfc5'), { order: 4 })
  // posisi anatomis telapak menghadap depan: radius di sisi ibu jari (luar), ulna di sisi kelingking (dalam)
  add('ulna', sides((s) => [taperTube([L([0.262, 1.145, -0.022], s), L([0.29, 1.02, -0.002], s), L([0.31, 0.905, 0.014], s)], (t) => 0.0068 - 0.0015 * t, 14, 8)]), bone('ulna', '#e9dcc2'), { order: 4 })
  add('radius', sides((s) => [taperTube([L([0.27, 1.14, -0.008], s), L([0.302, 1.02, 0.01], s), L([0.328, 0.905, 0.028], s)], (t) => 0.0052 + 0.0018 * t, 14, 8)]), bone('radius', '#efe3ca'), { order: 4 })
  add('patela', sides((s) => [moved(new THREE.SphereGeometry(0.013, 10, 8), L([0.1, 0.51, 0.03], s), [0, 0, 0], [1, 1.2, 0.6])]), bone('patela', '#f1e6cf'), { order: 4 })
  add('tibia', sides((s) => [taperTube([L([0.096, 0.49, 0.004], s), L([0.1, 0.3, -0.005], s), L([0.101, 0.095, -0.012], s)], (t) => 0.012 - 0.003 * t, 16, 10)]), bone('tibia', '#ebdec4'), { order: 4 })
  add('fibula', sides((s) => [taperTube([L([0.122, 0.48, -0.01], s), L([0.123, 0.3, -0.015], s), L([0.122, 0.09, -0.02], s)], () => 0.005, 14, 6)]), bone('fibula', '#e4d7bb'), { order: 4 })
  // tulang kelangkang dan tulang ekor, menyambung ke ruas tulang belakang terbawah
  other.push(moved(blob([0.037, 0.05, 0.016], (n) => (n.y < 0 ? -0.022 * -n.y * Math.abs(n.x) : 0)), [0, 0.95, -0.066], [-0.3, 0, 0]))
  other.push(taperTube([[0, 0.905, -0.075], [0, 0.885, -0.07], [0, 0.872, -0.058]], (t) => 0.007 - 0.004 * t, 10, 8))
  other.push(...handBone(), ...footBone())
  add('tulang-lain', merge(other), mTulang, { order: 4 })
  add('panggul', merge(pelvis(false)), mat('panggul', '#ece0c6', 'tulang', { organ: 'panggul', map: tx.tulang, roughness: 0.5, sex: 'l' }), { order: 4 })
  add('panggul-p', merge(pelvis(true)), mat('panggul-p', '#ece0c6', 'tulang', { organ: 'panggul', map: tx.tulang, roughness: 0.5, sex: 'p' }), { order: 4 })

  yield { teks: 'Menyusun organ dalam', parts }
  // ================= ORGAN =================
  const tO = textures().organ
  // otak: dua belahan dengan lobus depan, lobus samping (temporal) yang turun di sisi, otak kecil di belakang bawah, dan batang otak
  const brain = (amp: number, w: number, h: number, parts = false) => {
    const g: THREE.BufferGeometry[] = []
    const lobes: THREE.BufferGeometry[][] = [[], [], [], []]
    const cereb: THREE.BufferGeometry[] = []
    for (const s of [1, -1] as const) {
      const hemi = (moved(blob([0.037, 0.044, 0.079], (n) => {
        let d = amp * Math.sin(n.x * 46 + n.y * 31) * Math.sin(n.y * 43 - n.z * 37) + amp * 0.55 * Math.sin(n.z * 71 + n.x * 23)
        if (n.x * s < -0.35) d -= 0.005 * Math.min(1, (-n.x * s - 0.35) * 2) // sisi dalam sedikit rata, membentuk celah tipis di tengah
        if (n.y < -0.35 && n.z > 0.25) d -= 0.014 * Math.min(1, (-n.y - 0.35) * 2) // dasar lobus depan di atas rongga mata
        if (n.y < -0.1 && n.x * s > 0.2 && n.z > -0.45 && n.z < 0.45) d += 0.011 * Math.min(1, (-n.y - 0.1) * 2.5) * (1 - Math.abs(n.z) / 0.45) // lobus temporal
        if (n.y < -0.55 && n.z < -0.2) d -= 0.012 // ruang untuk otak kecil
        return d
      }, w, h), [s * 0.0315, 1.688, -0.004]))
      g.push(hemi)
      // lobus: depan (frontal), ubun-ubun (parietal), samping bawah (temporal), belakang (oksipital)
      splitBy(hemi, 4, (c) => {
        const nz = (c.z + 0.004) / 0.079, ny = (c.y - 1.688) / 0.044, nx = (c.x - s * 0.0315) / 0.037 * s
        if (nz > 0.3 && !(ny < -0.25 && nx > 0.2 && nz < 0.55)) return 0
        if (nz < -0.55) return 3
        if (ny < -0.15 && nx > -0.2) return 2
        return 1
      }).forEach((q, i) => lobes[i].push(q))
      const cb = moved(blob([0.025, 0.017, 0.022], (n) => amp * 0.9 * Math.sin(n.y * 80)), [s * 0.022, 1.627, -0.055]) // otak kecil
      g.push(cb); cereb.push(cb)
    }
    const stem = taperTube([[0, 1.66, -0.012], [0, 1.63, -0.024], [0, 1.6, -0.032]], (t) => 0.0115 - 0.004 * t, 10, 12) // batang otak
    g.push(stem)
    return parts ? { lobes: lobes.map(merge), cereb: merge(cereb), stem } : merge(g)
  }
  {
    const b = brain(0.0016, 48, 36, true) as { lobes: THREE.BufferGeometry[]; cereb: THREE.BufferGeometry; stem: THREE.BufferGeometry }
    const lobeIds = ['lobus-frontal', 'lobus-parietal', 'lobus-temporal', 'lobus-oksipital']
    const lobeCol = ['#eab6b3', '#e4aeac', '#e8b9ae', '#dfa9ab']
    b.lobes.forEach((g, i) => add(lobeIds[i], g, mat(lobeIds[i], lobeCol[i], 'organ', { organ: lobeIds[i], roughness: 0.55, map: tO })))
    add('serebelum', b.cereb, mat('serebelum', '#d99ea0', 'organ', { organ: 'serebelum', roughness: 0.55, map: tO }))
    add('batang-otak', b.stem, mat('batang-otak', '#d6a19a', 'organ', { organ: 'batang-otak', roughness: 0.5 }))
  }
  // otak dalam warna saraf, hanya tampil bila lapisan saraf menyala tanpa lapisan organ
  add('otak-saraf', brain(0.0012, 32, 24) as THREE.BufferGeometry, mat('otak-saraf', '#f2c94c', 'saraf', { organ: 'otak', roughness: 0.5, emissive: '#3a2a00', alphaMul: 0.92 }), { order: 1 })
  // kelenjar hipofisis menggantung pada tangkai di dasar otak
  add('hipofisis', merge([moved(blob([0.0068, 0.006, 0.0065]), [0, 1.621, 0.013]), taperTube([[0, 1.645, 0.012], [0, 1.633, 0.013], [0, 1.624, 0.013]], () => 0.0022, 6, 8)]), mat('hipofisis', '#d98c5f', 'organ', { organ: 'hipofisis', roughness: 0.5 }))

  // mata
  const mMata = mat('mata', C.mataPutih, 'organ', { organ: 'mata', roughness: 0.25 })
  const mIris = mat('mata-iris', C.iris, 'organ', { organ: 'mata', roughness: 0.3 })
  const mPupil = mat('mata-pupil', C.pupil, 'organ', { organ: 'mata', roughness: 0.2 })
  const eyes: THREE.BufferGeometry[] = [], iris: THREE.BufferGeometry[] = [], pupil: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    eyes.push(moved(new THREE.SphereGeometry(0.0105, 20, 14), EYE(s)))
    const look: V3 = [Math.PI / 2, 0, 0]
    iris.push(moved(new THREE.SphereGeometry(0.01065, 20, 6, 0, Math.PI * 2, 0, 0.5), EYE(s), look))
    pupil.push(moved(new THREE.SphereGeometry(0.0108, 16, 4, 0, Math.PI * 2, 0, 0.22), EYE(s), look))
  }
  add('mata', merge(eyes), mMata); add('mata-iris', merge(iris), mIris); add('mata-pupil', merge(pupil), mPupil)

  // tiroid
  const mTiroid = mat('tiroid', C.tiroid, 'organ', { organ: 'tiroid', roughness: 0.5 })
  add('tiroid', merge([moved(blob([0.0085, 0.017, 0.0075]), [0.0135, 1.475, 0.035], [0, 0, -0.15]), moved(blob([0.0085, 0.017, 0.0075]), [-0.0135, 1.475, 0.035], [0, 0, 0.15]), moved(blob([0.012, 0.0055, 0.0045]), [0, 1.466, 0.041])]), mTiroid)

  // empat kelenjar paratiroid kecil di belakang tiroid
  add('paratiroid', merge(([1, -1] as const).flatMap((s) => [moved(blob([0.003, 0.0035, 0.0025]), [s * 0.0145, 1.486, 0.026]), moved(blob([0.003, 0.0035, 0.0025]), [s * 0.0145, 1.462, 0.026])])), mat('paratiroid', '#c97f4a', 'organ', { organ: 'paratiroid', roughness: 0.5 }))
  // timus di belakang tulang dada, di atas jantung
  add('timus', merge(([1, -1] as const).map((s) => moved(blob([0.014, 0.026, 0.008], (n) => 0.0012 * Math.sin(n.y * 25)), [s * 0.011, 1.39, 0.066], [0, 0, s * 0.12]))), mat('timus', '#d8b39a', 'organ', { organ: 'timus', roughness: 0.6 }))
  // tonsil di kiri dan kanan pangkal tenggorokan
  add('tonsil', merge(([1, -1] as const).map((s) => moved(blob([0.005, 0.008, 0.004]), [s * 0.013, 1.572, 0.03]))), mat('tonsil', '#e08a86', 'organ', { organ: 'tonsil', roughness: 0.5 }))
  // indra: telinga dalam (rumah siput dan saluran setengah lingkaran), rongga hidung, lidah
  add('telinga', merge(([1, -1] as const).flatMap((s) => {
    const g: THREE.BufferGeometry[] = []
    const spiral: V3[] = []
    for (let i = 0; i <= 30; i++) { const a = i * 0.42, r = 0.0055 * (1 - i / 38); spiral.push([s * (0.054 + 0.002 * (i / 30)), 1.636 + Math.sin(a) * r, -0.004 + Math.cos(a) * r]) }
    g.push(taperTube(spiral, (t) => 0.0018 - 0.0008 * t, 60, 6))
    for (const [rx, ry] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) g.push(moved(new THREE.TorusGeometry(0.0042, 0.0008, 6, 18), [s * 0.058, 1.646, -0.016], [rx, ry, 0]))
    g.push(taperTube([[s * 0.078, 1.64, -0.005], [s * 0.07, 1.641, -0.008], [s * 0.062, 1.64, -0.01]], () => 0.0028, 8, 8))
    return g
  })), mat('telinga', '#e7c2a0', 'organ', { organ: 'telinga', roughness: 0.45 }))
  add('hidung', merge([moved(blob([0.011, 0.022, 0.03], (n) => (n.y > 0.5 ? -0.006 : 0)), [0, 1.618, 0.058]), taperTube([[0, 1.643, 0.05], [0, 1.65, 0.038], [0, 1.652, 0.028]], () => 0.0024, 6, 8)]), mat('hidung', '#e5a597', 'organ', { organ: 'hidung', roughness: 0.5, alphaMul: 0.85 }))
  add('lidah', moved(blob([0.022, 0.009, 0.033], (n) => (n.y > 0.3 ? 0.0012 * Math.sin(n.x * 40) * Math.sin(n.z * 40) : 0)), [0, 1.577, 0.05]), mat('lidah', '#d8726c', 'organ', { organ: 'lidah', roughness: 0.6 }))
  // limfatik: kelenjar getah bening berkelompok di leher, ketiak, dada, perut, dan lipat paha
  add('kelenjar-getah-bening', merge(LYMPH_NODES.map(([x, y, z, r]) => moved(blob([r, r * 0.8, r * 0.9]), [x, y, z]))), mat('kelenjar-getah-bening', '#86c98a', 'organ', { organ: 'kelenjar-getah-bening', roughness: 0.5 }))
  add('limfa', merge(LYMPH_PATHS.map((p) => taperTube(p.pts, () => p.r, Math.max(10, p.pts.length * 8), 6))), mat('limfa', '#9bd49c', 'pembuluh', { part: 'limfa', roughness: 0.4, emissive: '#0b2a0c', alphaMul: 0.85 }), { order: 2 })

  // paru-paru (dengan trakea dan bronkus)
  const mParu = mat('paru', C.paru, 'organ', { organ: 'paru', roughness: 0.7, map: tO, alphaMul: 0.8 })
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
  const bron: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    bron.push(taperTube([[0, 1.39, 0.02], [s * 0.03, 1.36, 0.012], [s * 0.055, 1.34, 0.005]], (t) => 0.006 - 0.002 * t, 10, 8))
    // cabang bronkus: ke tiap lobus, lalu bercabang lagi
    const lobes: V3[] = s === 1 ? [[0.075, 1.39, 0.0], [0.085, 1.26, 0.01]] : [[-0.075, 1.39, 0.0], [-0.09, 1.32, 0.015], [-0.085, 1.25, 0.005]]
    for (const end of lobes) {
      bron.push(taperTube([[s * 0.055, 1.34, 0.005], [(s * 0.055 + end[0]) / 2, (1.34 + end[1]) / 2, 0.006], end], (t) => 0.0042 - 0.0016 * t, 8, 6))
      for (const k of [-1, 1]) bron.push(taperTube([end, [end[0] + s * 0.018, end[1] + k * 0.022, end[2] + k * 0.012]], (t) => 0.0026 - 0.0012 * t, 6, 5))
    }
  }
  for (let i = 0; i < 8; i++) trach.push(moved(new THREE.TorusGeometry(0.0092, 0.0015, 6, 16), [0, 1.565 - i * 0.022, 0.029], [Math.PI / 2, 0, 0]))
  add('trakea', merge(trach), mat('trakea', '#e6c3b8', 'organ', { organ: 'trakea', roughness: 0.5 }))
  add('bronkus', merge(bron), mat('bronkus', '#dfb3a7', 'organ', { organ: 'bronkus', roughness: 0.5 }))

  // jantung
  const mJantung = mat('jantung', C.jantung, 'organ', { organ: 'jantung', roughness: 0.42, map: tO })
  const heart: THREE.BufferGeometry[] = []
  heart.push(moved(blob([0.048, 0.06, 0.042], (n) => {
    let d = 0
    if (n.y < 0) d -= 0.028 * (-n.y) ** 1.6 * (1 - Math.abs(n.y)) // ujung meruncing
    if (n.y < -0.85) d -= 0.01
    if (n.y > 0.5) d -= 0.006
    return d
  }), [0, 0, 0], [-0.35, 0, 0.55]))
  heart.push(taperTube([[-0.005, 0.03, 0.0], [-0.008, 0.07, -0.004], [0.004, 0.09, -0.012], [0.02, 0.075, -0.035]], () => 0.011, 20, 12)) // pangkal aorta
  heart.push(taperTube([[0.006, 0.025, 0.02], [0.012, 0.06, 0.022], [0.025, 0.07, 0.012]], () => 0.009, 12, 10))
  // ruang jantung: bentuk luar tetap satu, dibagi menjadi serambi (atas) dan bilik (bawah), kanan dan kiri
  const shell = heart.shift()!
  const rooms = splitBy(shell, 4, (c) => {
    const upper = -c.x * 0.52 + c.y * 0.8 - c.z * 0.29 > 0.012
    const right = upper ? c.x < 0.002 : c.x * 0.75 - c.z * 0.66 < 0.004
    return (upper ? 0 : 2) + (right ? 0 : 1)
  })
  const roomIds = ['serambi-kanan', 'serambi-kiri', 'bilik-kanan', 'bilik-kiri']
  const roomCol = ['#9e3036', '#b22f35', '#93262c', '#a8222a']
  rooms.forEach((g, i) => add(roomIds[i], g, mat(roomIds[i], roomCol[i], 'organ', { organ: roomIds[i], roughness: 0.42, map: tO }), { anim: 'jantung', pivot: [0.02, 1.3, 0.035] }))
  add('jantung', merge(heart), mJantung, { anim: 'jantung', pivot: [0.02, 1.3, 0.035] })
  // empat katup jantung di perbatasan serambi, bilik, dan pembuluh besar
  add('katup-jantung', merge(([[-0.014, 0.012, 0.012], [0.014, 0.02, -0.006], [0.0, 0.036, 0.022], [0.006, 0.036, 0.004]] as V3[]).map((c, i) => moved(new THREE.TorusGeometry(i < 2 ? 0.009 : 0.0065, 0.0016, 6, 20), c, [1.1, 0.3, -0.4]))), mat('katup-jantung', '#f2d7b8', 'organ', { organ: 'katup-jantung', roughness: 0.4 }), { anim: 'jantung', pivot: [0.02, 1.3, 0.035] })
  add('jantung-vena', taperTube([[-0.036, -0.02, -0.01], [-0.04, 0.03, -0.012], [-0.036, 0.09, -0.01]], () => 0.0085, 16, 10), mat('jantung-vena', C.vena, 'organ', { organ: 'jantung', roughness: 0.4 }), { anim: 'jantung', pivot: [0.02, 1.3, 0.035] })

  // diafragma
  const mDia = mat('diafragma', C.diafragma, 'organ', { organ: 'diafragma', roughness: 0.6, side: THREE.DoubleSide, map: textures().otot, alphaMul: 0.72 })
  // kubah di bawah paru: tepinya melekat pada rusuk bawah, puncak kanan sedikit lebih tinggi karena ada hati di bawahnya
  const dome = new THREE.LatheGeometry([[0.0, 0.07], [0.03, 0.067], [0.06, 0.057], [0.085, 0.04], [0.105, 0.017], [0.118, -0.005], [0.124, -0.02]].map(([r, y]) => new THREE.Vector2(r, y)), 40)
  {
    const pa = dome.attributes.position
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i) * 0.72
      const domes = 0.008 * Math.exp(-(((Math.abs(x) - 0.055) / 0.03) ** 2)) - 0.006 * Math.exp(-((x / 0.025) ** 2)) // dua kubah, tengah sedikit cekung
      const back = z < 0 ? -0.022 * (-z / 0.09) ** 1.5 : 0 // bagian belakang melekat lebih rendah
      pa.setXYZ(i, x, y + domes * (y / 0.07) - 0.006 * (x / 0.12) + back * (1 - y / 0.07), z)
    }
    dome.computeVertexNormals()
  }
  add('diafragma', dome, mDia, { anim: 'diafragma', pivot: [0, 1.155, -0.005] })

  // hati
  const mHati = mat('hati', C.hati, 'organ', { organ: 'hati', roughness: 0.38, map: tO })
  add('hati', moved(blob([0.1, 0.052, 0.07], (n) => {
    let d = 0
    if (n.x > 0) d -= 0.045 * n.x ** 1.4 // menipis ke kiri
    if (n.y < -0.3) d -= 0.012
    if (n.y > 0.4) d += 0.006
    return d
  }), [-0.05, 1.138, 0.02], [0.1, 0, 0.12]), mHati)

  // kerongkongan
  add('kerongkongan', taperTube(ESOPHAGUS.slice(1), () => 0.0065, 40, 10), mat('kerongkongan', C.kerongkongan, 'organ', { part: 'kerongkongan', roughness: 0.5 }))

  // lambung
  const mLambung = mat('lambung', C.lambung, 'organ', { organ: 'lambung', roughness: 0.5, map: tO })
  // lambung berbentuk huruf J: kubah (fundus) di kiri atas di bawah diafragma, badan turun, lalu bagian ujung (antrum) naik ke kanan menuju pilorus
  add('lambung', merge([
    taperTube(STOMACH, (t) => (t < 0.15 ? 0.026 + 0.04 * t : t < 0.5 ? 0.032 : 0.032 - 0.04 * (t - 0.5)), 60, 16),
    moved(new THREE.SphereGeometry(0.026, 16, 12), STOMACH[0]),
  ]), mLambung)

  // pankreas: kepala dalam lengkung duodenum, badan dan ekor melintang di belakang lambung menuju limpa
  const rp = rng(11)
  const bumps = Array.from({ length: 40 }, () => rp())
  add('pankreas', merge([
    moved(blob([0.016, 0.019, 0.012], (n) => 0.0012 * Math.sin(n.x * 30 + n.y * 20)), [-0.026, 1.058, 0.004]),
    taperTube([[-0.022, 1.066, 0.004], [0.0, 1.078, -0.006], [0.03, 1.09, -0.016], [0.062, 1.1, -0.026], [0.092, 1.108, -0.036]], (t) => (0.0095 - 0.0042 * t) * (1 + 0.1 * bumps[Math.floor(t * 39)]), 40, 12),
  ]), mat('pankreas', C.pankreas, 'organ', { organ: 'pankreas', roughness: 0.7 }))

  // limpa
  add('limpa', moved(blob([0.022, 0.05, 0.035], (n) => (n.x < -0.3 ? -0.01 : 0)), [0.112, 1.15, -0.045], [0.3, -0.5, 0.2]), mat('limpa', C.limpa, 'organ', { organ: 'limpa', roughness: 0.4, map: tO }))

  // ginjal dan ureter
  const mGinjal = mat('ginjal', C.ginjal, 'organ', { organ: 'ginjal', roughness: 0.4, map: tO })
  const kid: THREE.BufferGeometry[] = []
  const ure: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    const y = KIDNEY_Y(s)
    kid.push(moved(blob([0.026, 0.052, 0.02], (n) => (n.x * s < -0.55 && Math.abs(n.y) < 0.4 ? -0.012 : 0)), [s * 0.066, y, -0.062], [0, s * 0.3, s * 0.18]))
    // ureter turun di sepanjang otot punggung bawah, melengkung masuk ke panggul, lalu ke dasar kandung kemih
    ure.push(taperTube([[s * 0.047, y - 0.012, -0.052], [s * 0.044, 1.02, -0.05], [s * 0.042, 0.97, -0.042], [s * 0.046, 0.935, -0.03], [s * 0.034, 0.9, -0.008], [s * 0.016, 0.893, 0.006]], () => 0.0024, 40, 6))
  }
  // uretra dari leher kandung kemih ke bawah
  ure.push(taperTube([[0, 0.882, 0.012], [0, 0.868, 0.02], [0, 0.852, 0.028]], (t) => 0.0032 - 0.0008 * t, 10, 8))
  add('ginjal', merge(kid), mGinjal)
  add('ureter', merge(ure), mat('ureter', '#e3c48c', 'organ', { part: 'ureter', roughness: 0.5 }))
  // kelenjar adrenal duduk seperti topi di kutub atas tiap ginjal
  add('adrenal', merge(([1, -1] as const).map((s) => moved(blob([0.015, 0.0095, 0.007], (n) => (n.y > 0.3 ? -0.002 : 0) - (n.x * s < -0.5 ? 0.003 : 0)), [s * 0.056, KIDNEY_Y(s) + 0.055, -0.06], [0, 0, s * -0.45]))), mat('adrenal', '#c98d4a', 'organ', { organ: 'adrenal', roughness: 0.6 }))

  // usus halus
  const mUsus = mat('usus-halus', C.usus, 'organ', { organ: 'usus-halus', roughness: 0.55, map: tO })
  add('duodenum', taperTube(DUODENUM, () => 0.01, 30, 10), mUsus)
  add('usus-halus', taperTube(smallIntestine(), () => 0.0105, 420, 10), mUsus)

  // usus besar
  const mUB = mat('usus-besar', C.ususBesar, 'organ', { organ: 'usus-besar', roughness: 0.55, map: tO })
  add('usus-besar', taperTube(LARGE_INTESTINE, (t) => (t > 0.9 ? 0.017 : 0.02) * (1 + 0.14 * Math.abs(Math.sin(t * 90))), 260, 14), mUB)
  add('usus-buntu', taperTube([[-0.08, 0.95, 0.03], [-0.07, 0.93, 0.035], [-0.068, 0.915, 0.03]], (t) => 0.005 - 0.002 * t, 10, 8), mUB)

  // kandung kemih
  add('kandung-kemih', moved(blob([0.03, 0.026, 0.025], (n) => (n.y > 0.6 ? -0.006 : 0) + (n.y < -0.7 ? -0.004 : 0)), [0, 0.904, 0.008]), mat('kandung-kemih', C.kandung, 'organ', { organ: 'kandung-kemih', roughness: 0.35 }))

  // ================= REPRODUKSI =================
  // laki-laki: dua testis di dalam skrotum, epididimis di belakang tiap testis, vas deferens naik ke panggul, prostat di bawah kandung kemih, penis
  const rL = (key: string, color: string, extra: { alphaMul?: number } = {}) => mat(key, color, 'organ', { organ: key, roughness: 0.5, sex: 'l', ...extra })
  const rP = (key: string, color: string, extra: { alphaMul?: number } = {}) => mat(key, color, 'organ', { organ: key, roughness: 0.5, sex: 'p', ...extra })
  add('testis', merge(([1, -1] as const).map((s) => moved(blob([0.0115, 0.0165, 0.0125]), [s * 0.016, 0.818, 0.062], [0.15, 0, s * 0.12]))), rL('testis', '#e3aaa2'))
  add('epididimis', merge(([1, -1] as const).map((s) => taperTube([[s * 0.017, 0.835, 0.056], [s * 0.022, 0.83, 0.05], [s * 0.024, 0.816, 0.049], [s * 0.021, 0.802, 0.053]], (t) => 0.0052 - 0.002 * t, 14, 8))), rL('epididimis', '#c9877a'))
  add('vas-deferens', merge(([1, -1] as const).map((s) => taperTube([[s * 0.021, 0.802, 0.053], [s * 0.026, 0.82, 0.046], [s * 0.03, 0.855, 0.052], [s * 0.048, 0.9, 0.05], [s * 0.05, 0.922, 0.02], [s * 0.038, 0.918, -0.006], [s * 0.016, 0.896, -0.016], [s * 0.005, 0.878, 0.002]], () => 0.0018, 40, 6))), rL('vas-deferens', '#e6cfa4'))
  add('prostat', moved(blob([0.016, 0.013, 0.012]), [0, 0.872, 0.013]), rL('prostat', '#c47e6c'))
  add('penis', merge([taperTube([[0, 0.868, 0.054], [0, 0.863, 0.068], [0, 0.846, 0.077], [0, 0.828, 0.08]], () => 0.011, 20, 14), moved(blob([0.0113, 0.012, 0.0115]), [0, 0.823, 0.081])]), rL('penis', '#d49c88'))
  add('skrotum', moved(blob([0.031, 0.026, 0.022], (n) => (n.y > 0.5 ? -0.006 : 0) + 0.002 * Math.sin(n.x * 30)), [0, 0.818, 0.062]), rL('skrotum', '#c58b78', { alphaMul: 0.45 }))
  // perempuan: dua ovarium di dinding samping panggul, tuba falopi menjangkau dari rahim, rahim di atas dan belakang kandung kemih, vagina, kelenjar susu
  add('ovarium', merge(([1, -1] as const).map((s) => moved(blob([0.0135, 0.0075, 0.0085]), [s * 0.054, 0.924, -0.014], [0, s * 0.4, 0]))), rP('ovarium', '#e6b2c4'))
  add('tuba-falopi', merge(([1, -1] as const).flatMap((s) => [
    taperTube([[s * 0.019, 0.95, -0.012], [s * 0.034, 0.953, -0.01], [s * 0.054, 0.947, -0.006], [s * 0.066, 0.934, -0.012], [s * 0.062, 0.924, -0.022]], (t) => 0.0018 + 0.0022 * t, 30, 8),
    ...[-0.5, 0, 0.5].map((a) => taperTube([[s * 0.062, 0.924, -0.022], [s * (0.062 + 0.004 * a), 0.918 + 0.004 * a, -0.028]], () => 0.0011, 4, 5)),
  ])), rP('tuba-falopi', '#e79eac'))
  add('uterus', merge([moved(blob([0.024, 0.03, 0.017], (n) => (n.y < -0.3 ? -0.012 * (-n.y - 0.3) * (1 - Math.abs(n.y)) : 0)), [0, 0.935, -0.016], [0.45, 0, 0]), taperTube([[0, 0.914, -0.024], [0, 0.904, -0.026]], () => 0.009, 6, 10)]), rP('uterus', '#d67a89'))
  add('vagina', taperTube([[0, 0.906, -0.027], [0, 0.89, -0.02], [0, 0.872, -0.008], [0, 0.856, 0.006]], (t) => 0.0095 - 0.0015 * t, 18, 12), rP('vagina', '#e296a3'))
  add('kelenjar-susu', merge(([1, -1] as const).flatMap((s) => {
    const g: THREE.BufferGeometry[] = [moved(blob([0.036, 0.034, 0.016]), [s * 0.062, 1.302, 0.088])]
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; g.push(moved(blob([0.009, 0.008, 0.009]), [s * 0.062 + Math.cos(a) * 0.022, 1.302 + Math.sin(a) * 0.02, 0.096])) }
    return g
  })), rP('kelenjar-susu', '#f0c6a4'))

  yield { teks: 'Menyusun pembuluh darah dan saraf', parts }
  // ================= PEMBULUH DARAH =================
  const mArteri = mat('arteri', C.arteri, 'pembuluh', { part: 'pembuluh', roughness: 0.35, emissive: '#3a0000' })
  const mVena = mat('vena', C.vena, 'pembuluh', { part: 'pembuluh', roughness: 0.35, emissive: '#00103a' })
  const art: THREE.BufferGeometry[] = []
  const ven: THREE.BufferGeometry[] = []
  // pembuluh utama punya bahan sendiri supaya bisa diklik
  const NAMED: [string, RegExp, 'arteri' | 'vena'][] = [['aorta', /^aorta$/, 'arteri'], ['vena-kava', /^vena-cava$/, 'vena'], ['arteri-karotis', /^karotis-/, 'arteri'], ['arteri-pulmonalis', /^pulmo-a-/, 'vena'], ['vena-porta', /^porta$/, 'vena'], ['arteri-femoralis', /^kaki-a-/, 'arteri']]
  const named: Record<string, THREE.BufferGeometry[]> = {}
  for (const p of bloodPaths()) {
    const g = taperTube(p.pts, () => p.r, Math.max(12, p.pts.length * 8), 8)
    const hit = NAMED.find(([, re]) => re.test(p.id))
    if (hit) (named[hit[0]] ??= []).push(g)
    else (p.kind === 'arteri' ? art : ven).push(g)
  }
  add('arteri', merge(art), mArteri, { order: 2 })
  add('vena', merge(ven), mVena, { order: 2 })
  for (const [id, , kind] of NAMED) add(id, merge(named[id]), mat(id, kind === 'arteri' ? '#dc3434' : id === 'vena-porta' ? '#5b4fc4' : '#3b63c9', 'pembuluh', { organ: id, roughness: 0.35, emissive: kind === 'arteri' ? '#3a0000' : '#00103a' }), { order: 2 })

  // ================= SARAF =================
  const mSaraf = mat('saraf', C.saraf, 'saraf', { part: 'saraf', roughness: 0.4, emissive: '#5a4200' })
  const nv: THREE.BufferGeometry[] = []
  const NERVES: [string, RegExp][] = [['sumsum-tulang-belakang', /^(sumsum|cauda-)/], ['saraf-optik', /^optik-/], ['saraf-vagus', /^vagus-/], ['pleksus-brakialis', /^pleksus-/], ['saraf-skiatik', /^kaki-/]]
  const nNamed: Record<string, THREE.BufferGeometry[]> = {}
  for (const p of nervePaths()) {
    const g = taperTube(p.pts, (t) => p.r * (1 - (p.taper ?? 0) * Math.max(0, (t - 0.75) / 0.25)), Math.max(10, p.pts.length * 8), 6)
    const hit = NERVES.find(([, re]) => re.test(p.id))
    if (hit) (nNamed[hit[0]] ??= []).push(g)
    else nv.push(g)
  }
  add('saraf', merge(nv), mSaraf, { order: 1 })
  for (const [id] of NERVES) add(id, merge(nNamed[id]), mat(id, '#f5cf55', 'saraf', { organ: id, roughness: 0.4, emissive: '#5a4200' }), { order: 1 })

  _parts = parts
  return parts
}

export const COLORS = C
