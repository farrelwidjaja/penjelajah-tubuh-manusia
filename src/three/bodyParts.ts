// Seluruh bagian model tubuh dibuat di sini sebagai daftar mesh.
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { taperTube, blob, limb, lathe, merge, moved, splitBy, warp, slab, type V3, rng } from './geo.ts'
import { J, L, SPINE, EYE, KIDNEY_Y, LYMPH_PATHS, LYMPH_NODES, bloodPaths, nervePaths, ESOPHAGUS, STOMACH, DUODENUM, smallIntestine, COLON, SIGMOID, RECTUM, SPINAL_CORD } from './anatomy.ts'
import { mat, md, textures } from './materials.ts'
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
  pankreas: '#e3a86c',
  tiroid: '#c9605f',
  diafragma: '#c9675c',
  arteri: '#d32f2f',
  vena: '#3b63c9',
  saraf: '#f2c94c',
  kerongkongan: '#d88b7c',
  mataPutih: '#f4f1ea',
  iris: '#4a6b8a',
  pupil: '#0a0a0a',
}

/** Daun telinga: lempeng berlekuk dengan lingkar luar (heliks) melengkung dari depan atas ke belakang lalu turun ke cuping, tonjolan kecil (tragus) di depan liang. */
function earPinna(s: 1 | -1, k: number): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = []
  // daun telinga mekar ke luar sekitar 27 derajat dari pangkal depannya, seperti telinga sungguhan, supaya bentuknya tetap tampak
  // dari depan (Indra tampak depan) dan tidak hanya terlihat dari tepinya; zw adalah letak depan-belakang di dunia
  const X = (zw: number) => s * (0.0755 + 0.5 * Math.max(0, 0.001 - zw))
  const shell = warp(blob([0.0024, 0.0185 * k, 0.0105 * k], (n) => (n.x * s > 0.3 && Math.hypot(n.y, n.z) < 0.7 ? -0.0011 : 0), 20, 16), (x, y, z) => {
    return [X(-0.0085 + z) + x, 1.6415 + y, -0.0085 + z]
  })
  g.push(shell)
  const helix: V3[] = [[0, 1.6565, 0.0005], [0, 1.6605, -0.006], [0, 1.6565, -0.0155], [0, 1.6455, -0.0195], [0, 1.632, -0.0175], [0, 1.624, -0.0115]].map(([, y, z]) => { const zw = -0.0085 + (z + 0.0085) * k; return [X(zw), 1.6415 + (y - 1.6415) * k, zw] as V3 })
  g.push(taperTube(helix, (t) => (0.0021 - 0.0004 * t) * k, 30, 8))
  // cuping: lempeng pipih yang menyatu dengan tepi bawah daun telinga, bukan bola yang menggantung di luar
  g.push(moved(blob([0.0023, 0.0048 * k, 0.0044 * k]), [X(-0.0092) + s * 0.0009, 1.6415 - 0.0175 * k, -0.0092]))
  const tz = -0.0005 + 0.002 * (k - 1)
  g.push(moved(blob([0.0024, 0.0036, 0.0026]), [X(tz) + s * 0.0017, 1.638, tz]))
  return g
}

let _parts: Part[] | null = null
/** Hasil yang sudah jadi (bila ada), supaya tidak dibangun ulang. */
export const builtParts = () => _parts
export type Stage = { teks: string; parts: Part[] }
export const STAGE_COUNT = 5
/** Semua bagian sekaligus (dipakai alat uji dan perender pemeriksa). */
/** Menarik titik-titik geometri yang berada di luar permukaan pembungkus ke dalamnya, sedalam margin. Letak di dalam atau di luar
 *  ditentukan dari titik terdekat di permukaan pembungkus dan arah hadap segitiganya (jarak bertanda). */
function fitInside(geos: THREE.BufferGeometry[], shells: THREE.BufferGeometry[], margin: number) {
  const trees = shells.map((g) => { const c = g.clone(); return { bvh: new MeshBVH(c), g: c } })
  const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c3 = new THREE.Vector3(), fn = new THREE.Vector3()
  for (const g of geos) {
    const pos = g.attributes.position
    let changed = false
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i)
      for (const t of trees) {
        const hit = t.bvh.closestPointToPoint(p)
        if (!hit || hit.distance > 0.06) continue
        const idx = t.g.index!, sp = t.g.attributes.position
        a.fromBufferAttribute(sp, idx.getX(hit.faceIndex * 3)); b.fromBufferAttribute(sp, idx.getX(hit.faceIndex * 3 + 1)); c3.fromBufferAttribute(sp, idx.getX(hit.faceIndex * 3 + 2))
        fn.subVectors(c3, b).cross(a.clone().sub(b)).normalize()
        const signed = p.clone().sub(hit.point).dot(fn)
        if (signed > -margin) { p.copy(hit.point).addScaledVector(fn, -margin); changed = true }
      }
      pos.setXYZ(i, p.x, p.y, p.z)
    }
    if (changed) { pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere() }
  }
}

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
  const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  skin.push(moved(blob([0.078, 0.108, 0.098], (n) => {
    let d = 0
    const ax = Math.abs(n.x)
    if (n.y < -0.15) d -= 0.022 * Math.min(1, (-n.y - 0.15) * 1.6) * ax // rahang menyempit
    if (n.z > 0.3) {
      // hidung: batang dari pangkal di antara mata sampai ujung, dengan cuping di kiri dan kanan
      const prof = sm(0.06, -0.12, n.y) * (1 - sm(-0.3, -0.36, n.y))
      d += 0.027 * prof * Math.max(0, 1 - (n.x / (0.085 + 0.1 * sm(-0.05, -0.3, n.y))) ** 2) ** 2
      // bibir atas dan bawah dengan garis mulut di antaranya
      const lip = Math.max(0, 1 - (n.x / 0.24) ** 2)
      d += 0.0045 * lip * (Math.exp(-(((n.y + 0.445) / 0.035) ** 2)) + Math.exp(-(((n.y + 0.53) / 0.04) ** 2)))
      d -= 0.002 * lip * Math.exp(-(((n.y + 0.49) / 0.012) ** 2))
      // dagu dan tulang alis
      if (n.y < -0.66) d += 0.006 * Math.max(0, 1 - (n.x / 0.32) ** 2) * sm(-0.66, -0.78, n.y)
      d += 0.004 * Math.exp(-(((n.y - 0.1) / 0.06) ** 2)) * sm(0.12, 0.25, ax) * (1 - sm(0.45, 0.6, ax))
      // tulang pipi
      d += 0.004 * Math.exp(-(((n.y + 0.15) / 0.12) ** 2)) * Math.exp(-(((ax - 0.5) / 0.15) ** 2))
    }
    for (const e of eyeDirs) { const dx = (n.x - e.x) / 0.21, dy = (n.y - e.y) / 0.12, r2 = dx * dx + dy * dy; if (r2 < 1 && n.z > 0) d -= 0.019 * (1 - r2) ** 1.3 } // rongga mata, tempat bola mata tampak
    if (n.y > 0.2 && n.z < 0) d += 0.006 // belakang kepala
    return d
  }, 64, 48), J.head))
  for (const s of [1, -1] as const) skin.push(...earPinna(s, 1.15))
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
  skin.push(...handFlesh(1, 0.0084), ...footFlesh(1))
  // bibir dan alis, bagian dari kulit wajah
  const mBibir = mat('kulit-bibir', '#b9665c', 'kulit', { organ: 'kulit', roughness: 0.55 })
  const mAlis = mat('kulit-alis', '#4a3226', 'kulit', { organ: 'kulit', roughness: 0.9 })
  add('kulit-bibir', merge([moved(blob([0.0135, 0.0029, 0.0032], (n) => (n.y > 0.3 && Math.abs(n.x) < 0.2 ? -0.0008 : 0)), [0, 1.5975, 0.0925]), moved(blob([0.013, 0.0034, 0.0033]), [0, 1.5893, 0.0905])]), mBibir, { order: 6 })
  add('kulit-alis', merge(([1, -1] as const).map((s) => taperTube([[s * 0.012, 1.6545, 0.1005], [s * 0.028, 1.6575, 0.099], [s * 0.043, 1.6525, 0.0915]], (t) => 0.0022 - 0.001 * t, 12, 6))), mAlis, { order: 6 })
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
  muscles.push(...handFlesh(0.9, 0.0076), ...footFlesh(0.9))
  add('otot', merge([...muscles, lathe([[0.0, 0.84], [0.1, 0.845], [0.148, 0.88], [0.156, 0.93], [0.144, 1.0], [0.132, 1.06], [0.132, 1.12], [0.143, 1.2], [0.156, 1.28], [0.165, 1.35], [0.16, 1.41], [0.12, 1.455], [0.055, 1.475], [0.0, 1.48]], 0.6, 40)]), mOtot, { order: 5 })
  add('otot-p', merge([...muscles, lathe([[0.0, 0.84], [0.106, 0.845], [0.158, 0.88], [0.166, 0.93], [0.154, 1.0], [0.129, 1.06], [0.124, 1.12], [0.136, 1.2], [0.148, 1.28], [0.155, 1.35], [0.152, 1.41], [0.115, 1.455], [0.052, 1.475], [0.0, 1.48]], 0.6, 40)]), mat('otot-p', C.otot, 'otot', { part: 'otot', map: tx.otot, roughness: 0.55, sex: 'p' }), { order: 5 })

  // wajah lapisan otot: otot lingkar mata, bola mata, otot hidung, dan otot lingkar mulut. Tanpa ini kepala lapisan otot polos
  // dari depan maupun belakang, sehingga tampak depan mudah dikira punggung (dada dikira belikat, perut dikira punggung bawah)
  {
    const face: THREE.BufferGeometry[] = []
    const eyesO: THREE.BufferGeometry[] = []
    const irisO: THREE.BufferGeometry[] = []
    for (const s of [1, -1] as const) {
      const ring = new THREE.TorusGeometry(0.0128, 0.0042, 10, 28); ring.scale(1, 0.78, 0.8)
      face.push(moved(ring, [s * 0.0295, 1.6385, 0.0815]))
      eyesO.push(moved(new THREE.SphereGeometry(0.0102, 18, 12), [s * 0.0295, 1.638, 0.0778]))
      irisO.push(moved(new THREE.SphereGeometry(0.0046, 14, 10), [s * 0.0295, 1.638, 0.0858]))
      // otot pipi (zigomatikus) dari tulang pipi ke sudut mulut
      face.push(taperTube([[s * 0.048, 1.628, 0.066], [s * 0.034, 1.608, 0.075], [s * 0.019, 1.594, 0.077]], (t) => 0.0048 - 0.0015 * t, 10, 8))
    }
    face.push(moved(blob([0.0072, 0.0165, 0.0085]), [0, 1.619, 0.0865]))
    const mouth = new THREE.TorusGeometry(0.0125, 0.0042, 10, 28); mouth.scale(1, 0.55, 0.8)
    face.push(moved(mouth, [0, 1.5925, 0.0755]))
    add('otot-wajah', merge(face), mat('otot-wajah', '#b5463c', 'otot', { part: 'otot', map: tx.otot, roughness: 0.5 }), { order: 5 })
    add('otot-mata', merge(eyesO), mat('otot-mata', '#ece4da', 'otot', { part: 'otot', roughness: 0.3 }), { order: 5 })
    add('otot-iris', merge(irisO), mat('otot-iris', '#3d2a22', 'otot', { part: 'otot', roughness: 0.3 }), { order: 5 })
  }
  // otot utama yang bisa diklik, menempel di atas lapisan otot dasar
  const musc = (id: string, color: string) => mat(id, color, 'otot', { organ: id, map: tx.otot, roughness: 0.5 })
  const belly = (pts: V3[], r: number) => taperTube(pts, (t) => 0.006 + r * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.8, 24, 14)
  add('deltoid', sides((s) => [moved(blob([0.058, 0.055, 0.054], (n) => (n.y < -0.3 ? -0.02 * (-n.y - 0.3) : 0)), L([0.168, 1.415, -0.008], s))]), musc('deltoid', '#c84e42'), { order: 5 })
  // permukaan lapisan otot dasar di badan (lathe berpenampang elips): otot dada, perut, dan punggung diletakkan menempel di atasnya,
  // supaya otot depan benar-benar tampak dari depan dan otot punggung tidak mencuat ke samping
  const SHELL: [number, number][] = [[0.0, 0.84], [0.1, 0.845], [0.148, 0.88], [0.156, 0.93], [0.144, 1.0], [0.132, 1.06], [0.132, 1.12], [0.143, 1.2], [0.156, 1.28], [0.165, 1.35], [0.16, 1.41], [0.12, 1.455], [0.055, 1.475], [0.0, 1.48]]
  const shellR = (y: number) => {
    for (let i = 0; i < SHELL.length - 1; i++) { const [r0, y0] = SHELL[i], [r1, y1] = SHELL[i + 1]; if (y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0) }
    return 0.1
  }
  /** Titik di permukaan badan pada sudut phi (0 = depan, pi = belakang, positif ke kiri tubuh) dan tinggi y, digeser keluar sejauh off. */
  const onShell = (phi: number, y: number, off: number) => {
    const r = shellR(y)
    const n = new THREE.Vector3(Math.sin(phi), 0, Math.cos(phi) / 0.6).normalize()
    return new THREE.Vector3(r * Math.sin(phi), y, 0.6 * r * Math.cos(phi)).addScaledVector(n, off)
  }
  const bump = (u: number, w: number) => Math.sin(Math.PI * u) ** 0.6 * Math.sin(Math.PI * w) ** 0.6
  // otot dada: kipas dari tulang dada ke arah ketiak, menyempit di sisi luar
  add('pektoralis', sides((s) => [slab((u, w) => {
    const yc = 1.352 + 0.02 * u, hh = 0.068 * (1 - 0.62 * u)
    return onShell(s * (0.1 + 0.96 * u), yc - hh + 2 * hh * w, 0.0012)
  }, (u, w) => 0.0016 + 0.0095 * bump(u, w), 18, 12)]), musc('pektoralis', '#cf5246'), { order: 5 })
  // otot perut: dua jalur di kiri dan kanan garis tengah, dibagi tiga sekat melintang menjadi kotak-kotak
  add('otot-perut', sides((s) => [slab((u, w) => {
    const y = 0.95 + 0.29 * w
    const x = s * (0.006 + (0.03 + 0.014 * w) * u)
    return onShell(Math.asin(x / shellR(y)), y, 0.0012)
  }, (u, w) => 0.0014 + 0.0075 * Math.sin(Math.PI * u) ** 0.5 * Math.sin(Math.PI * w) ** 0.3 * (1 - 0.7 * [0.36, 0.58, 0.8].reduce((m, k) => Math.max(m, Math.exp(-(((w - k) / 0.028) ** 2))), 0)), 12, 28)]), musc('otot-perut', '#c9483e'), { order: 5 })
  add('trisep', sides((s) => [belly([L([0.188, 1.39, -0.04], s), L([0.208, 1.32, -0.056], s), L([0.232, 1.24, -0.058], s), L([0.256, 1.17, -0.046], s)], 0.026)]), musc('trisep', '#c54a3f'), { order: 5 })
  // otot latisimus: lembar lebar di punggung bawah, dari tulang belakang naik ke ketiak
  add('latisimus', sides((s) => [slab((u, w) => {
    const y0 = 1.06 + 0.14 * u, y1 = 1.24 + 0.08 * u
    return onShell(s * (Math.PI - 0.12 - 1.18 * u), y0 + (y1 - y0) * w, 0.0012)
  }, (u, w) => 0.0016 + 0.008 * bump(u, w), 18, 12)]), musc('latisimus', '#b9443b'), { order: 5 })
  add('gluteus', sides((s) => [moved(blob([0.06, 0.07, 0.03], (n) => (n.y > 0.5 ? -0.008 * (n.y - 0.5) : 0)), L([0.072, 0.926, -0.056], s))]), musc('gluteus', '#c24a40'), { order: 5 })
  add('kuadrisep', sides((s) => [belly([L([0.09, 0.9, 0.03], s), L([0.096, 0.78, 0.048], s), L([0.1, 0.64, 0.045], s), L([0.099, 0.53, 0.032], s)], 0.04)]), musc('kuadrisep', '#cc5044'), { order: 5 })
  add('hamstring', sides((s) => [belly([L([0.086, 0.88, -0.035], s), L([0.094, 0.76, -0.05], s), L([0.098, 0.64, -0.046], s), L([0.098, 0.54, -0.032], s)], 0.036)]), musc('hamstring', '#b8463c'), { order: 5 })
  add('betis', sides((s) => [belly([L([0.1, 0.48, -0.03], s), L([0.1, 0.4, -0.048], s), L([0.1, 0.3, -0.04], s), L([0.101, 0.19, -0.022], s)], 0.03)]), musc('betis', '#c34b40'), { order: 5 })

  const mBisep = mat('bisep', '#de5a4c', 'otot', { organ: 'bisep', map: tx.otot, roughness: 0.5 })
  const bis: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    bis.push(taperTube([L([0.19, 1.39, 0.02], s), L([0.207, 1.33, 0.04], s), L([0.228, 1.25, 0.042], s), L([0.252, 1.17, 0.022], s)], (t) => 0.008 + 0.027 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8, 24, 14))
  }
  add('bisep', merge(bis), mBisep, { order: 5 })

  // otot tidak boleh menembus kulit: titik otot yang berada di luar kulit (laki-laki atau perempuan) ditarik ke dalam, 1,5 mm di bawah
  // permukaan kulit. Tanpa ini perut otot bisep, trisep, betis, dan paha mencuat keluar lengan dan tungkai kulit di beberapa sudut,
  // terlihat saat kulit muncul kembali sesudah Kembalikan tampilan
  // lapisan otot dasar ditarik lebih dalam (4 mm) daripada otot bernama (1,5 mm), supaya otot bernama tetap duduk di atasnya
  const shells = parts.filter((q) => q.key === 'kulit' || q.key === 'kulit-p').map((q) => q.geo)
  fitInside(parts.filter((q) => q.key === 'otot' || q.key === 'otot-p').map((q) => q.geo), shells, 0.004)
  fitInside(parts.filter((q) => md(q.mat).layer === 'otot' && q.key !== 'otot' && q.key !== 'otot-p').map((q) => q.geo), shells, 0.0015)
  yield { teks: 'Menyusun tulang', parts }
  // ================= TULANG =================
  const mTulang = mat('tulang', C.tulang, 'tulang', { part: 'tulang', map: tx.tulang, roughness: 0.5 })
  const mTengkorak = mat('tengkorak', C.tulang, 'tulang', { organ: 'tengkorak', map: tx.tulang, roughness: 0.45 })
  const mRongga = mat('tengkorak-rongga', '#3a2f28', 'tulang', { organ: 'tengkorak', roughness: 0.9 })
  const skull: THREE.BufferGeometry[] = []
  skull.push(moved(blob([0.072, 0.078, 0.09], (n) => (n.y < -0.3 && n.z < 0.3 ? -0.015 : 0)), [0, 1.668, -0.002]))
  skull.push(moved(blob([0.056, 0.048, 0.042], (n) => (n.y < -0.2 ? -0.01 * Math.abs(n.x) : 0)), [0, 1.61, 0.045]))
  // rahang bawah: cabang tegak naik sampai sendi rahang di depan liang telinga, sudut rahang, lalu badan rahang ke dagu yang memeluk gigi bawah
  {
    const half: V3[] = [[0.0555, 1.633, -0.007], [0.0545, 1.602, -0.006], [0.0515, 1.572, 0.0], [0.044, 1.563, 0.036], [0.028, 1.5595, 0.065], [0, 1.5575, 0.079]]
    const jaw: V3[] = [...half, ...half.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z] as V3)]
    skull.push(taperTube(jaw, (t) => 0.0065 + 0.0035 * Math.sin(Math.PI * t), 40, 10))
    // badan rahang bawah setinggi kira-kira 2,5 cm: tepi bawah rahang disatukan dengan tepi atasnya sehingga rahang tampak
    // sebagai lempeng tulang yang memeluk gigi, bukan batang bulat
    for (const f of [0.34, 0.67, 1]) {
      const low: V3[] = half.slice(2).map(([x, y, z]) => [x * (1 - 0.03 * f), y - 0.013 * f, z - 0.002 * f] as V3)
      skull.push(taperTube([...low, ...low.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z] as V3)], (t) => 0.006 + 0.002 * Math.sin(Math.PI * t), 32, 10))
    }
    for (const sx of [1, -1]) skull.push(moved(blob([0.0055, 0.0045, 0.0065]), [sx * 0.0555, 1.634, -0.007]))
  }
  for (const s of [1, -1] as const) skull.push(moved(blob([0.01, 0.007, 0.024]), [s * 0.062, 1.622, 0.022], [0, s * 0.25, 0]))
  // pelana tulang (sella turcica) di dasar tengkorak, tempat kelenjar hipofisis duduk
  skull.push(moved(blob([0.0125, 0.0055, 0.0115], (n) => (n.y > 0.1 && Math.abs(n.x) < 0.75 && Math.abs(n.z) < 0.75 ? -0.0042 * (1 - Math.max(Math.abs(n.x), Math.abs(n.z)) / 0.75) : 0), 24, 16), [0, 1.6255, 0.011]))
  add('tengkorak', merge(skull), mTengkorak, { order: 4 })
  const holes: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) holes.push(moved(new THREE.CircleGeometry(0.016, 20), [s * 0.03, 1.638, 0.0855], [0, s * 0.3, 0]))
  holes.push(moved(new THREE.CircleGeometry(0.009, 12), [0, 1.605, 0.0875], [0, 0, 0], [0.8, 1.2, 1]))
  add('tengkorak-rongga', merge(holes), mRongga, { order: 4 })
  const teeth: THREE.BufferGeometry[] = []
  for (let i = 0; i < 10; i++) { const a = -0.9 + (i / 9) * 1.8; teeth.push(moved(new THREE.BoxGeometry(0.007, 0.01, 0.006), [Math.sin(a) * 0.038, 1.582, 0.04 + Math.cos(a) * 0.04], [0, a, 0])) }
  for (let i = 0; i < 10; i++) { const a = -0.88 + (i / 9) * 1.76; teeth.push(moved(new THREE.BoxGeometry(0.0065, 0.009, 0.0055), [Math.sin(a) * 0.036, 1.5715, 0.039 + Math.cos(a) * 0.038], [0, a, 0])) }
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
    // bantalan (diskus) di bawah tiap badan ruas, supaya dari depan tidak ada celah tempat sumsum terlihat
    if (i < N - 1) {
      const pd = spineCurve.getPointAt(((i + 1) / N) * 0.985)
      const disc = new THREE.CylinderGeometry(r * 0.94, r * 0.94, 0.42 * (0.58 / N), 14)
      disc.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), spineCurve.getTangentAt(((i + 1) / N) * 0.985))); disc.translate(pd.x, pd.y, pd.z)
      grp.push(disc)
    }
    // lengkung ruas (pedikel dan lamina) yang melingkari saluran sumsum di belakang badan ruas
    const cr = i < 7 ? 0.0085 : i < 19 ? 0.0078 : 0.0092
    let cz = p.z - r - cr - 0.0006
    for (let k = 0; k < SPINAL_CORD.length - 1; k++) {
      const a = SPINAL_CORD[k], b = SPINAL_CORD[k + 1]
      if (p.y <= a[1] && p.y >= b[1]) { cz = a[2] + ((p.y - a[1]) / (b[1] - a[1])) * (b[2] - a[2]); break }
    }
    const ring = new THREE.TorusGeometry(cr + 0.0016, 0.0022, 6, 18)
    ring.rotateX(Math.PI / 2); ring.applyQuaternion(q); ring.translate(p.x, p.y, cz)
    grp.push(ring)
    const spin = new THREE.BoxGeometry(0.008, 0.008, 0.026)
    spin.rotateX(i < 7 ? 0.1 : i < 19 ? 0.6 : 0.2)
    spin.translate(p.x, p.y - 0.004, cz - cr - 0.011)
    grp.push(spin)
    // taju melintang kiri dan kanan keluar dari sisi lengkung, tidak melintang di depan saluran
    const tl = 0.025 * (i < 19 ? 0.8 : 1) - cr * 0.5
    for (const sx of [1, -1]) {
      const trans = new THREE.BoxGeometry(tl, 0.006, 0.008)
      trans.translate(p.x + sx * (cr + 0.0016 + tl / 2), p.y, cz)
      grp.push(trans)
    }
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
      // rusuk melayang (11 dan 12) pendek: berakhir runcing di sisi pinggang, tidak sampai ke depan
      if (i >= 10) { ribs.push(taperTube([[s * 0.02, y, -0.078], [s * w * 0.72, y - 0.008, -0.088], [s * w * 0.97, y - 0.03, -0.045], [s * w * 0.93, y - 0.046, -0.008]], (t) => 0.0052 - 0.003 * t, 30, 7)); continue }
      const pts: V3[] = [[s * 0.02, y, -0.078], [s * w * 0.72, y - 0.006, -0.09], [s * w, y - 0.03, -0.025], [s * w * 0.9, y - 0.058, 0.045]]
      if (i < 7) pts.push([s * w * 0.55, y - 0.075 - i * 0.004, 0.085], [s * 0.0155, y - 0.075 - i * 0.012, 0.098])
      else if (i < 10) pts.push([s * w * 0.6, y - 0.08, 0.08], [s * (0.05 + (i - 7) * 0.01), 1.2 - (i - 7) * 0.006, 0.09])
      else pts.push([s * w * 0.8, y - 0.07, 0.07])
      ribs.push(taperTube(pts, (t) => 0.0055 - 0.0015 * t, 36, 7))
    }
  }
  // tulang dada: pegangan lebar di atas, badan meramping, ujung pedang di bawah
  // tulang dada: pegangan (manubrium) lebar bertakik di atas, badan agak melebar di tengah, taju pedang kecil dan tumpul di bawah
  const st = new THREE.Shape()
  const half: [number, number][] = ([[0, 0.077], [0.012, 0.085], [0.025, 0.083], [0.027, 0.066], [0.017, 0.05], [0.017, 0.042], [0.02, 0.0], [0.021, -0.035], [0.014, -0.064], [0.007, -0.07], [0.005, -0.086]] as [number, number][]).map(([x, y]) => [x * 0.84, y * 0.92])
  st.moveTo(...half[0])
  for (const p of half.slice(1)) st.lineTo(p[0], p[1])
  st.lineTo(-0.0035, -0.086 * 0.92)
  for (const p of half.slice(1, -1).reverse()) st.lineTo(-p[0], p[1])
  st.lineTo(0, 0.077 * 0.92)
  const sternum = new THREE.ExtrudeGeometry(st, { depth: 0.0065, bevelEnabled: true, bevelThickness: 0.0018, bevelSize: 0.0018, bevelSegments: 2, curveSegments: 6 })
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
  add('klavikula', sides((s) => [taperTube([L([0.022, 1.428, 0.084], s), L([0.05, 1.44, 0.082], s), L([0.09, 1.452, 0.066], s), L([0.157, 1.452, -0.008], s)], (t) => 0.0056 + 0.0012 * Math.abs(t - 0.45), 20, 8)]), bone('klavikula', '#eee2c9'), { order: 4 })
  // tulang belikat: lempeng segitiga yang melengkung mengikuti punggung rusuk, dengan tonjolan (spina) yang berakhir di akromion tempat ujung tulang selangka bertemu, serta mangkuk sendi bahu yang dangkal
  add('skapula', sides((s) => {
    const A = new THREE.Vector3(0.066, 1.432, 0), B = new THREE.Vector3(0.078, 1.272, 0), Cg = new THREE.Vector3(0.15, 1.41, 0)
    const plate = slab((u, v) => {
      const p = A.clone().lerp(Cg, u).lerp(B, v * (0.55 + 0.45 * (1 - u)) + v * 0.45 * u)
      const k = (p.x - 0.06) / 0.095
      return new THREE.Vector3(s * p.x, p.y, -0.094 + 0.055 * k * k)
    }, (u, v) => 0.0026 + 0.003 * u * (1 - v) + 0.0018 * (1 - v), 14, 12, s === -1)
    return [
      plate,
      taperTube([L([0.07, 1.398, -0.097], s), L([0.11, 1.418, -0.088], s), L([0.145, 1.438, -0.062], s), L([0.158, 1.448, -0.03], s)], (t) => 0.0042 + 0.0022 * Math.sin(Math.PI * t), 20, 8),
      moved(blob([0.012, 0.004, 0.015]), L([0.161, 1.451, -0.02], s)),
      moved(blob([0.006, 0.0135, 0.0105]), L([0.153, 1.412, -0.018], s)),
      taperTube([L([0.128, 1.43, -0.04], s), L([0.135, 1.432, -0.018], s), L([0.142, 1.424, -0.002], s)], (t) => 0.0042 - 0.0015 * t, 10, 8),
    ]
  }), bone('skapula', '#e7dabf'), { order: 4 })
  add('humerus', sides((s) => [moved(new THREE.SphereGeometry(0.02, 12, 10), L([0.175, 1.42, -0.01], s)), taperTube([L([0.178, 1.41, -0.01], s), L([0.222, 1.28, -0.015], s), L([0.258, 1.16, -0.02], s)], () => 0.0095, 14, 10), moved(blob([0.017, 0.012, 0.012]), L([0.26, 1.155, -0.018], s))]), bone('humerus', '#ecdfc5'), { order: 4 })
  // posisi anatomis telapak menghadap depan: radius di sisi ibu jari (luar), ulna di sisi kelingking (dalam)
  add('ulna', sides((s) => [taperTube([L([0.258, 1.145, -0.026], s), L([0.284, 1.02, -0.008], s), L([0.304, 0.9, 0.01], s)], (t) => 0.0068 - 0.0015 * t, 14, 8)]), bone('ulna', '#e9dcc2'), { order: 4 })
  add('radius', sides((s) => [taperTube([L([0.274, 1.14, -0.01], s), L([0.309, 1.02, 0.007], s), L([0.334, 0.9, 0.024], s)], (t) => 0.0052 + 0.0018 * t, 14, 8)]), bone('radius', '#efe3ca'), { order: 4 })
  add('patela', sides((s) => [moved(new THREE.SphereGeometry(0.013, 10, 8), L([0.1, 0.51, 0.03], s), [0, 0, 0], [1, 1.2, 0.6])]), bone('patela', '#f1e6cf'), { order: 4 })
  add('tibia', sides((s) => [taperTube([L([0.096, 0.49, 0.004], s), L([0.1, 0.3, -0.005], s), L([0.101, 0.095, -0.012], s)], (t) => 0.012 - 0.003 * t, 16, 10)]), bone('tibia', '#ebdec4'), { order: 4 })
  add('fibula', sides((s) => [taperTube([L([0.122, 0.48, -0.01], s), L([0.123, 0.3, -0.015], s), L([0.122, 0.09, -0.02], s)], () => 0.005, 14, 6)]), bone('fibula', '#e4d7bb'), { order: 4 })
  // tulang kelangkang dan tulang ekor kini menjadi bagian panggul supaya panggul tampil menyatu
  other.push(...footBone())
  // tulang tangan: pergelangan, telapak, dan ruas jari, termasuk ibu jari, bisa dicari dan diklik
  add('tulang-tangan', merge(handBone()), bone('tulang-tangan', '#ece0c6'), { order: 4 })
  add('ibu-jari', merge(handBone('ibu-jari')), bone('ibu-jari', '#ece0c6'), { order: 4 })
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
      const hemi = (moved(warp(blob([0.0365, 0.045, 0.08], (n) => {
        const wv = Math.sin(n.x * 29 + n.y * 21 + 2.2 * Math.sin(n.z * 9)) * Math.sin(n.y * 27 - n.z * 23 + 2 * Math.sin(n.x * 8))
        let d = amp * (0.55 - 1.6 * Math.abs(wv)) // lekuk (sulkus) sempit di antara lipatan (girus) yang membulat
        if (n.x * s < -0.3) d -= 0.007 * Math.min(1, (-n.x * s - 0.3) * 2) // sisi dalam sedikit rata, membentuk celah tipis di tengah
        if (n.y < -0.35 && n.z > 0.25) d -= 0.014 * Math.min(1, (-n.y - 0.35) * 2) // dasar lobus depan di atas rongga mata
                if (n.y < -0.2 && n.y > -0.6 && n.x * s > 0.5 && n.z > -0.2 && n.z < 0.35) d -= 0.004 // celah samping (fisura lateral) di atas lobus temporal
        if (n.y < -0.5 && n.z < -0.3) d -= 0.008 * Math.min(1, (-n.y - 0.5) * 3) // ruang untuk otak kecil
        return d
      }, w, h), (x, y, z) => {
        // lobus temporal turun di sisi bawah, di belakang rongga mata, menutupi sisi otak kecil bila dilihat dari depan
        const nx = x / 0.037 * s, ny = y / 0.044, nz = z / 0.079
        const lat = Math.min(1, Math.max(0, (nx + 0.05) / 0.5)), low = Math.min(1, Math.max(0, (0.1 - ny) / 0.7))
        const zz = Math.max(0, 1 - Math.abs(nz + 0.12) / 0.55)
        return [x * (1 - 0.16 * Math.max(0, ny) ** 2), y - 0.024 * lat * low * Math.pow(zz, 0.6), z]
      }), [s * 0.0295, 1.688, -0.004]))
      g.push(hemi)
      // lobus: depan (frontal), ubun-ubun (parietal), samping bawah (temporal), belakang (oksipital)
      splitBy(hemi, 4, (c) => {
        const nz = (c.z + 0.004) / 0.08, ny = (c.y - 1.688) / 0.045, nx = (c.x - s * 0.0295) / 0.0365 * s
        if (nz > 0.3 && !(ny < -0.25 && nx > 0.2 && nz < 0.55)) return 0
        if (nz < -0.55) return 3
        if (ny < -0.15 && nx > -0.2) return 2
        return 1
      }).forEach((q, i) => lobes[i].push(q))
    }
    // otak kecil: satu badan selebar otak belakang, dengan lipatan halus melintang (folia) dan alur tengah (vermis)
    const cb = moved(blob([0.039, 0.0195, 0.025], (n) => {
      let d = amp * 1.1 * (0.5 - Math.abs(Math.sin(n.y * 34 + n.z * 6))) * 1.4
      if (Math.abs(n.x) < 0.14 && n.z < 0) d -= 0.0035 * (1 - Math.abs(n.x) / 0.14)
      if (n.z > 0.35 && Math.abs(n.x) < 0.35) d -= 0.012 * (n.z - 0.35) * (1 - Math.abs(n.x) / 0.35) // cekungan depan untuk batang otak
      if (n.y > 0.4) d -= 0.004 * (n.y - 0.4) // atas rata di bawah otak besar
      return d
    }, 56, 32), [0, 1.637, -0.052])
    g.push(cb); cereb.push(cb)
    // batang otak: otak tengah, pons yang menonjol ke depan, lalu medula yang menyambung ke sumsum tulang belakang
    const stem = merge([
      taperTube([[0, 1.662, -0.01], [0, 1.645, -0.016], [0, 1.628, -0.022], [0, 1.612, -0.03], [0, 1.597, -0.037]], (t) => 0.0105 - 0.0045 * t, 16, 14),
      moved(blob([0.0135, 0.0105, 0.0095], (n) => amp * 0.6 * Math.sin(n.y * 40)), [0, 1.632, -0.015]),
    ])
    g.push(stem)
    return parts ? { lobes: lobes.map(merge), cereb: merge(cereb), stem } : merge(g)
  }
  {
    const b = brain(0.0021, 72, 54, true) as { lobes: THREE.BufferGeometry[]; cereb: THREE.BufferGeometry; stem: THREE.BufferGeometry }
    const lobeIds = ['lobus-frontal', 'lobus-parietal', 'lobus-temporal', 'lobus-oksipital']
    const lobeCol = ['#ecb8b4', '#e2aaa9', '#e9bfae', '#dca4a8']
    b.lobes.forEach((g, i) => add(lobeIds[i], g, mat(lobeIds[i], lobeCol[i], 'organ', { organ: lobeIds[i], roughness: 0.55, map: tO })))
    add('serebelum', b.cereb, mat('serebelum', '#cf9296', 'organ', { organ: 'serebelum', roughness: 0.55, map: tO }))
    add('batang-otak', b.stem, mat('batang-otak', '#d6a19a', 'organ', { organ: 'batang-otak', roughness: 0.5 }))
  }
  // otak dalam warna saraf, hanya tampil bila lapisan saraf menyala tanpa lapisan organ
  add('otak-saraf', brain(0.0012, 32, 24) as THREE.BufferGeometry, mat('otak-saraf', '#f2c94c', 'saraf', { organ: 'otak', roughness: 0.5, emissive: '#3a2a00', alphaMul: 0.92 }), { order: 1 })
  // kelenjar hipofisis duduk tepat di bawah hipotalamus dengan tangkai pendek
  add('hipofisis', merge([moved(blob([0.0062, 0.0052, 0.0058]), [0, 1.6335, 0.012]), taperTube([[0, 1.645, 0.009], [0, 1.6405, 0.0105], [0, 1.637, 0.0115]], () => 0.0017, 6, 8)]), mat('hipofisis', '#d98c5f', 'organ', { organ: 'hipofisis', roughness: 0.5 }))
  // sela tursika: lekuk berbentuk pelana di tulang baji tempat hipofisis duduk, dengan dinding belakang (dorsum sela) yang lebih tinggi
  {
    const cup = moved(new THREE.SphereGeometry(0.0084, 20, 10, 0, Math.PI * 2, Math.PI / 2 + 0.35, Math.PI / 2 - 0.35), [0, 1.6345, 0.012])
    const floor = moved(blob([0.0125, 0.0048, 0.0105], (n) => (n.y > 0.5 ? -0.002 : 0)), [0, 1.6248, 0.012])
    const dorsum = moved(blob([0.0065, 0.0058, 0.0018]), [0, 1.6352, 0.0042], [-0.15, 0, 0])
    const tuber = moved(blob([0.006, 0.0022, 0.0016]), [0, 1.6315, 0.0205])
    // badan dan sayap tulang baji serta klivus menyambungkan sela tursika ke dinding dan dasar tengkorak, jadi sela tursika
    // adalah bagian tengkorak (lapisan tulang), bukan cakram yang melayang
    const wings = moved(blob([0.054, 0.0034, 0.0115], (n) => 0.0012 * n.x * n.x), [0, 1.6285, 0.0165])
    const clivus = taperTube([[0, 1.6335, 0.0035], [0, 1.6245, -0.0095], [0, 1.6125, -0.0245]], (t) => 0.0058 - 0.0012 * t, 10, 10)
    add('sela-tursika', merge([cup, floor, dorsum, tuber, wings, clivus]), mat('sela-tursika', C.tulang, 'tulang', { organ: 'tengkorak', roughness: 0.6, side: THREE.DoubleSide }), { order: 4 })
  }
  // hipotalamus di dasar otak, di atas hipofisis; kelenjar pineal kecil di tengah otak bagian belakang
  add('hipotalamus', moved(blob([0.0085, 0.0055, 0.0075]), [0, 1.6475, 0.006]), mat('hipotalamus', '#d4878a', 'organ', { organ: 'hipotalamus', roughness: 0.5 }))
  add('pineal', moved(blob([0.0036, 0.0032, 0.0048], (n) => 0.0004 * Math.sin(n.z * 18)), [0, 1.674, -0.03], [-0.4, 0, 0]), mat('pineal', '#c9875e', 'organ', { organ: 'pineal', roughness: 0.5 }))

  // mata
  const mMata = mat('mata', C.mataPutih, 'organ', { organ: 'mata', roughness: 0.25 })
  const mIris = mat('mata-iris', C.iris, 'organ', { organ: 'mata', roughness: 0.3 })
  const mPupil = mat('mata-pupil', C.pupil, 'organ', { organ: 'mata', roughness: 0.2 })
  const eyes: THREE.BufferGeometry[] = [], iris: THREE.BufferGeometry[] = [], pupil: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    eyes.push(moved(new THREE.SphereGeometry(0.0098, 22, 16), EYE(s)))
    const look: V3 = [Math.PI / 2, 0, 0]
    iris.push(moved(new THREE.SphereGeometry(0.00995, 20, 6, 0, Math.PI * 2, 0, 0.5), EYE(s), look))
    pupil.push(moved(new THREE.SphereGeometry(0.0101, 16, 4, 0, Math.PI * 2, 0, 0.22), EYE(s), look))
  }
  // kelopak mata: cincin jaringan di tepi depan bola mata, sehingga yang tampak hanya bagian depan bola mata di celah kelopak,
  // bukan bola utuh yang menonjol seperti mata boneka
  const lids: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    const e = EYE(s)
    const lid = new THREE.TorusGeometry(0.0086, 0.0026, 10, 28)
    lid.scale(1, 0.72, 1)
    lids.push(moved(lid, [e[0], e[1], e[2] + 0.0062]))
  }
  add('mata-kelopak', merge(lids), mat('mata-kelopak', '#c98d7a', 'organ', { organ: 'mata', roughness: 0.6 }))
  // rongga mata: mangkuk jaringan yang membungkus bola mata kecuali tudung depannya, sehingga dari samping pun bola mata
  // tampak duduk di rongganya dan hanya bagian depannya yang terlihat
  // rongga mata: lekukan gelap yang lebih lebar dari bola mata dan terbuka ke depan, dengan bibir rongga (tepi tulang) melingkar di
  // depannya, sehingga dari samping pun bola mata tampak duduk di dalam cekungan, bukan hanya separuh belakangnya yang gelap
  const cups: THREE.BufferGeometry[] = [], rims: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    const e = EYE(s)
    cups.push(moved(new THREE.SphereGeometry(0.0132, 24, 16, 0, Math.PI * 2, 1.0, Math.PI - 1.0), [e[0], e[1], e[2] - 0.0012], [Math.PI / 2, 0, 0]))
    const rim = new THREE.TorusGeometry(0.0126, 0.0016, 10, 32)
    rim.scale(1.05, 0.9, 1)
    rims.push(moved(rim, [e[0], e[1], e[2] + 0.0058]))
  }
  add('mata-mangkuk', merge(cups), mat('mata-mangkuk', '#1f1210', 'organ', { organ: 'mata', roughness: 0.9, side: THREE.DoubleSide }))
  add('mata-rongga-tepi', merge(rims), mat('mata-rongga-tepi', '#8f6f5c', 'organ', { organ: 'mata', roughness: 0.75 }))
  add('mata', merge(eyes), mMata); add('mata-iris', merge(iris), mIris); add('mata-pupil', merge(pupil), mPupil)

  // tiroid
  const mTiroid = mat('tiroid', C.tiroid, 'organ', { organ: 'tiroid', roughness: 0.5 })
  add('tiroid', merge([moved(blob([0.0085, 0.017, 0.0075]), [0.0135, 1.475, 0.035], [0, 0, -0.15]), moved(blob([0.0085, 0.017, 0.0075]), [-0.0135, 1.475, 0.035], [0, 0, 0.15]), moved(blob([0.012, 0.0055, 0.0045]), [0, 1.466, 0.041])]), mTiroid)

  // empat kelenjar paratiroid kecil di belakang tiroid
  add('paratiroid', merge(([1, -1] as const).flatMap((s) => [moved(blob([0.0028, 0.0033, 0.0022]), [s * 0.019, 1.486, 0.0285]), moved(blob([0.0028, 0.0033, 0.0022]), [s * 0.019, 1.462, 0.0285])])), mat('paratiroid', '#c97f4a', 'organ', { organ: 'paratiroid', roughness: 0.5 }))
  // timus di belakang tulang dada, di atas jantung
  add('timus', merge(([1, -1] as const).map((s) => moved(blob([0.011, 0.021, 0.006], (n) => 0.0008 * Math.sin(n.y * 25)), [s * 0.0085, 1.395, 0.07], [0, 0, s * 0.12]))), mat('timus', '#e6a99c', 'organ', { organ: 'timus', roughness: 0.6 }))
  // tonsil di kiri dan kanan pangkal tenggorokan
  // tonsil palatina: sepasang gumpalan seperti buah badam di dinding kiri dan kanan tenggorokan, di samping pangkal lidah,
  // permukaannya berlekuk (kripta)
  add('tonsil', merge(([1, -1] as const).map((s) => moved(blob([0.0056, 0.0098, 0.0062], (n) => -0.0007 * Math.max(0, Math.sin(n.y * 14) * Math.sin(n.z * 11))), [s * 0.0262, 1.589, 0.031], [0.15, s * 0.3, s * 0.12]))), mat('tonsil', '#c9606a', 'organ', { organ: 'tonsil', roughness: 0.55 }))
  // indra: daun telinga, liang telinga, gendang telinga, dan telinga dalam (rumah siput serta saluran setengah lingkaran) yang tersambung
  // daun telinga dan liang telinga dalam satu bagian; telinga tengah dan dalam tiap sisi bagian tersendiri (namanya berakhiran sisi),
  // supaya dari samping telinga dalam sisi seberang tidak tampak menembus tengkorak tembus pandang (lihat EarSides di Animator)
  const mTelinga = mat('telinga', '#e7c2a0', 'organ', { organ: 'telinga', roughness: 0.45 })
  const earInner: Record<string, THREE.BufferGeometry[]> = { '1': [], '-1': [] }
  const earOuter: Record<string, THREE.BufferGeometry[]> = { '1': [], '-1': [] }
  ;([1, -1] as const).forEach((s) => {
    const g = earOuter[String(s)]
    const gi = earInner[String(s)]
    g.push(...earPinna(s, 0.86))
    // telinga tengah dan dalam diletakkan rapat di balik liang telinga dan sedikit ke belakang, tepat di balik daun telinga, sehingga
    // dari samping depan (tur 13) daun telinga, liang, gendang, dan rumah siput terbaca sebagai satu telinga, bukan spiral lepas di depannya
    g.push(taperTube([[s * 0.0785, 1.6395, -0.0058], [s * 0.0752, 1.6395, -0.0076], [s * 0.0714, 1.639, -0.0099], [s * 0.0675, 1.638, -0.012]], () => 0.003, 12, 10)) // liang telinga: mulainya di dalam cekungan daun telinga, tidak menonjol keluar
    // gendang telinga selebar ujung liang, sehingga terbaca sebagai ujung liang, bukan cakram lepas di samping daun telinga
    gi.push(moved(new THREE.CylinderGeometry(0.0032, 0.0032, 0.0006, 16), [s * 0.0672, 1.638, -0.012], [0, 0, Math.PI / 2])) // gendang telinga
    gi.push(taperTube([[s * 0.0675, 1.638, -0.012], [s * 0.065, 1.6385, -0.011], [s * 0.0625, 1.637, -0.010]], () => 0.0011, 6, 6)) // tulang pendengaran
    const spiral: V3[] = []
    for (let i = 0; i <= 30; i++) { const a = i * 0.42, r = 0.0044 * (1 - i / 38); spiral.push([s * (0.0605 - 0.003 * (i / 30)), 1.6365 + Math.sin(a) * r, -0.0125 + Math.cos(a) * r]) }
    gi.push(taperTube(spiral, (t) => 0.0019 - 0.0008 * t, 60, 6))
    gi.push(moved(blob([0.003, 0.0035, 0.0035]), [s * 0.0625, 1.6395, -0.0145])) // ruang depan (vestibulum) yang menyatukan rumah siput dan saluran
    for (const [rx, ry] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) gi.push(moved(new THREE.TorusGeometry(0.0036, 0.0008, 6, 18), [s * 0.0628, 1.6435, -0.0175], [rx, ry, 0]))
  })
  // daun telinga dan liang tiap sisi juga bagian tersendiri, supaya dari samping daun telinga sisi seberang ikut tidak digambar
  add('telinga-1', merge(earOuter['1']), mTelinga)
  add('telinga-2', merge(earOuter['-1']), mTelinga)
  add('telinga-dalam-1', merge(earInner['1']), mTelinga)
  add('telinga-dalam-2', merge(earInner['-1']), mTelinga)
  // tulang pelipis bagian batu yang membungkus liang telinga, telinga tengah, dan telinga dalam: dibuat tembus pandang supaya
  // rumah siput tetap terlihat, sekaligus menunjukkan bahwa telinga tertanam di sisi kepala, bukan menggantung di tangkai
  const mPelipis = mat('telinga-tulang', '#e2d6bd', 'organ', { organ: 'telinga', roughness: 0.7, alphaMul: 0.5 })
  add('telinga-tulang-1', moved(blob([0.0075, 0.0082, 0.0098]), [0.064, 1.6395, -0.0135]), mPelipis, { order: 5 })
  add('telinga-tulang-2', moved(blob([0.0075, 0.0082, 0.0098]), [-0.064, 1.6395, -0.0135]), mPelipis, { order: 5 })
  // hidung: hidung luar (pangkal, batang, ujung, cuping) dan rongga hidung di belakangnya yang turun ke tenggorokan
  {
    const nose = warp(new THREE.SphereGeometry(1, 22, 18), (x, y, z) => {
      const t = (1 - y) / 2 // 0 di pangkal, 1 di dasar
      const w = 0.82 * (0.0066 + 0.0068 * Math.pow(t, 1.6) + (t > 0.72 ? 0.004 * Math.sin((t - 0.72) / 0.28 * Math.PI / 2) * (Math.abs(x) > 0.5 ? 1 : 0.4) : 0))
      const zf = 0.0905 + 0.0118 * Math.pow(t, 1.3) - (t > 0.9 ? 0.008 * (t - 0.9) / 0.1 : 0)
      const zb = 0.078 + 0.004 * t
      return [x * w, 1.646 - 0.034 * t + (t > 0.85 ? 0.002 : 0), zb + (zf - zb) * (z + 1) / 2]
    })
    const nostril: THREE.BufferGeometry[] = ([1, -1] as const).map((s) => moved(blob([0.0022, 0.0009, 0.0031]), [s * 0.0042, 1.6125, 0.0955]))
    // rongga hidung dibuat sempit dan rendah, di bawah garis mata, supaya dari samping tidak menyatu dengan bola mata dan terbaca
    // sebagai bola mata lonjong yang memanjang ke belakang
    const cavity = moved(blob([0.0062, 0.0075, 0.016], (n) => (Math.abs(n.x) < 0.15 ? -0.0015 : 0)), [0, 1.6155, 0.07])
    const naso = taperTube([[0, 1.6145, 0.055], [0, 1.609, 0.042], [0, 1.6, 0.03], [0, 1.586, 0.023]], (t) => 0.0052 - 0.0012 * t, 12, 10) // rongga hidung belakang ke tenggorokan
    // langit-langit keras: lantai rongga hidung sekaligus atap mulut, menyambungkan hidung dengan rongga mulut dan lidah
    const palate = moved(blob([0.019, 0.0024, 0.028], (n) => (n.z > 0.6 ? -0.004 * (n.z - 0.6) : 0)), [0, 1.6045, 0.06])
    add('hidung', merge([nose, cavity, naso, palate]), mat('hidung', '#d39a87', 'organ', { organ: 'hidung', roughness: 0.55, alphaMul: 0.9 }))
    add('hidung-lubang', merge(nostril), mat('hidung-lubang', '#5a2a26', 'organ', { organ: 'hidung', roughness: 0.8 }))
  }
  // lidah: badan lidah di dasar mulut, ujung di belakang gigi depan, pangkal melengkung turun ke tenggorokan
  add('lidah', warp(blob([0.0152, 0.0095, 0.0195], (n) => (n.y > 0.3 ? 0.0009 * Math.sin(n.x * 40) * Math.sin(n.z * 40) : 0) - (n.y > 0.6 && Math.abs(n.x) < 0.12 ? 0.0015 : 0), 32, 20), (x, y, z) => {
    const back = Math.max(0, (-z - 0.008) / 0.022) // 0 di depan, 1 di pangkal
    return [x * (1 - 0.25 * Math.max(0, z / 0.0195)) * (1 - 0.12 * back), 1.5905 + y * (1 + 0.8 * back) - 0.02 * back * back, 0.047 + z - 0.006 * back]
  }), mat('lidah', '#d8726c', 'organ', { organ: 'lidah', roughness: 0.6 }))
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
  // aurikel kiri: kantong serambi kiri yang menyembul di tepi kiri atas jantung, di samping batang arteri pulmonalis,
  // satu-satunya bagian serambi kiri yang tampak dari depan
  rooms[1] = merge([rooms[1], moved(blob([0.0145, 0.0075, 0.0105], (n) => (n.x > 0.3 ? -0.002 * n.x : 0) + (n.y < -0.4 ? 0.0015 * Math.sin(n.x * 9) : 0)), [0.031, 0.033, 0.016], [0.2, 0.25, -0.45])])
  const roomIds = ['serambi-kanan', 'serambi-kiri', 'bilik-kanan', 'bilik-kiri']
  const roomCol = ['#9e3036', '#b22f35', '#93262c', '#a8222a']
  rooms.forEach((g, i) => add(roomIds[i], g, mat(roomIds[i], roomCol[i], 'organ', { organ: roomIds[i], roughness: 0.42, map: tO }), { anim: 'jantung', pivot: [0.02, 1.3, 0.035] }))
  add('jantung', merge(heart), mJantung, { anim: 'jantung', pivot: [0.02, 1.3, 0.035] })
  // empat katup jantung di perbatasan serambi, bilik, dan pembuluh besar
  add('katup-jantung', merge(([[-0.014, 0.012, 0.012], [0.014, 0.02, -0.006], [0.0, 0.036, 0.022], [0.006, 0.036, 0.004]] as V3[]).map((c, i) => moved(new THREE.TorusGeometry(i < 2 ? 0.009 : 0.0065, 0.0016, 6, 20), c, [1.1, 0.3, -0.4]))), mat('katup-jantung', '#f2d7b8', 'organ', { organ: 'katup-jantung', roughness: 0.4 }), { anim: 'jantung', pivot: [0.02, 1.3, 0.035] })
  // empat vena pulmonalis yang bermuara di dinding belakang serambi kiri, membawa darah kaya oksigen dari paru-paru
  add('serambi-kiri-vena', merge(([[[0.01, 0.038, -0.03], [0.03, 0.046, -0.036], [0.05, 0.05, -0.036]], [[0.01, 0.024, -0.03], [0.03, 0.018, -0.036], [0.05, 0.016, -0.036]], [[-0.008, 0.038, -0.03], [-0.03, 0.046, -0.04], [-0.055, 0.05, -0.04]], [[-0.008, 0.024, -0.03], [-0.03, 0.018, -0.04], [-0.055, 0.016, -0.04]]] as V3[][]).map((pts) => taperTube(pts, () => 0.0042, 10, 8))), mat('serambi-kiri-vena', '#c4383e', 'organ', { organ: 'serambi-kiri', roughness: 0.4 }), { anim: 'jantung', pivot: [0.02, 1.3, 0.035] })
  add('jantung-vena', taperTube([[-0.036, -0.02, -0.01], [-0.04, 0.03, -0.012], [-0.036, 0.09, -0.01]], () => 0.0085, 16, 10), mat('jantung-vena', C.vena, 'organ', { organ: 'jantung', roughness: 0.4 }), { anim: 'jantung', pivot: [0.02, 1.3, 0.035] })

  // diafragma
  const mDia = mat('diafragma', C.diafragma, 'organ', { organ: 'diafragma', roughness: 0.6, side: THREE.DoubleSide, map: textures().otot })
  // kubah otot di bawah paru: puncaknya menyangga dasar paru, tepinya melekat melingkar pada rusuk bawah, tulang dada, dan ruas pinggang;
  // kubah kanan sedikit lebih tinggi karena hati di bawahnya; bagian tengah berupa tendon pusat yang berwarna lebih pucat
  const DOME_TOP = 0.066 * 1.35
  const domeAt = (x: number, y: number, z: number): V3 => {
    const domes = 0.008 * Math.exp(-(((Math.abs(x) - 0.055) / 0.032) ** 2)) * (x < 0 ? 1.15 : 1) - 0.005 * Math.exp(-((x / 0.025) ** 2))
    const back = z < 0 ? -0.024 * (-z / 0.1) ** 1.5 : 0
    // tepi depan melekat tinggi di tulang rusuk bawah dan ujung tulang dada, jadi bagian depan kubah tidak menggantung di depan hati
    // di sisi kiri dan kanan tepi depan lebih rendah, sehingga dari depan garis atasnya melengkung seperti kubah, bukan lurus mendatar
    const front = 0.05 * THREE.MathUtils.clamp((z + 0.05) / 0.12, 0, 1) ** 0.8 * (1 - 0.8 * (Math.abs(x) / 0.13) ** 1.5)
    return [x, y + domes * (y / DOME_TOP) - 0.004 * (x / 0.13) + (back + front) * (1 - y / DOME_TOP), z]
  }
  const shapeDome = (g: THREE.BufferGeometry, lift = 0) => {
    const pa = g.attributes.position
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) * 0.98, z = pa.getZ(i) * (pa.getZ(i) < 0 ? 0.64 : 0.74); const q = domeAt(x, pa.getY(i), z); pa.setXYZ(i, q[0], q[1] + lift, q[2]) }
    g.computeVertexNormals()
    return g
  }
  // kubah dibuat lebih tinggi (puncak 9 cm di atas tepi, dulu 7 cm) supaya dari depan atas, seperti di sistem Pernapasan, puncaknya tetap
  // menjulang di atas tepi depan dan terbaca sebagai kubah, bukan pita datar
  const prof: [number, number][] = ([[0.0, 0.066], [0.03, 0.063], [0.06, 0.055], [0.084, 0.044], [0.101, 0.031], [0.112, 0.017], [0.118, 0.004], [0.12, -0.006]] as [number, number][]).map(([r, y]) => [r, y > 0 ? y * 1.35 : y])
  const dense = prof.flatMap(([r, y], i) => (i === 0 ? [[r, y]] : [1, 2, 3, 4].map((k) => [prof[i - 1][0] + (r - prof[i - 1][0]) * k / 4, prof[i - 1][1] + (y - prof[i - 1][1]) * k / 4])))
  const dome = shapeDome(new THREE.LatheGeometry(dense.map(([r, y]) => new THREE.Vector2(r, y)), 64))
  // bayangan kubah: bagian puncak lebih terang, tepi lebih gelap, supaya dari depan atas lengkung kubahnya terbaca, bukan cakram rata
  {
    const pa = dome.attributes.position
    let y0 = Infinity, y1 = -Infinity
    for (let i = 0; i < pa.count; i++) { y0 = Math.min(y0, pa.getY(i)); y1 = Math.max(y1, pa.getY(i)) }
    const col = new Float32Array(pa.count * 3)
    for (let i = 0; i < pa.count; i++) { const t = Math.pow(THREE.MathUtils.clamp((pa.getY(i) - y0) / (y1 - y0), 0, 1), 0.8); const k = 0.5 + 0.5 * t; col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k }
    dome.setAttribute('color', new THREE.BufferAttribute(col, 3))
    mDia.vertexColors = true
  }
  add('diafragma', dome, mDia, { anim: 'diafragma', pivot: [0, 1.155, -0.005] })
  const tendon = shapeDome(new THREE.LatheGeometry([[0.0, 0.07], [0.026, 0.0682], [0.048, 0.0638]].map(([r, y]) => new THREE.Vector2(r, y * 1.35 - 0.0045)), 36), 0.0012)
  { const pa = tendon.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i); pa.setXYZ(i, x * 1.35, pa.getY(i) - 0.003 * Math.abs(x) / 0.045, z * (0.85 + 0.35 * Math.max(0, z / 0.04))) } tendon.computeVertexNormals() }
  add('diafragma-tendon', tendon, mat('diafragma-tendon', '#e7d3c2', 'organ', { organ: 'diafragma', roughness: 0.5, side: THREE.DoubleSide }), { anim: 'diafragma', pivot: [0, 1.155, -0.005] })

  // hati
  const mHati = mat('hati', C.hati, 'organ', { organ: 'hati', roughness: 0.38, map: tO })
  // hati: lobus kanan besar dan tebal di bawah kubah kanan diafragma, menipis ke lobus kiri yang menutupi bagian depan lambung;
  // permukaan atas cembung mengikuti diafragma, permukaan bawah lebih datar dan miring ke belakang, tepi bawah depan tajam
  add('hati', warp(new THREE.SphereGeometry(1, 48, 32), (x, y, z) => {
    const u = (x + 1) / 2 // 0 di kanan tubuh, 1 di ujung lobus kiri
    const T = 0.105 * Math.pow(1 - u, 1.15) + 0.013
    const yc = 1.13 + 0.044 * u
    const groove = z > 0.4 && y > 0 ? 0.003 * Math.exp(-(((u - 0.62) / 0.04) ** 2)) : 0 // alur ligamen falsiformis yang memisahkan lobus kanan dan kiri
    const Y = yc + (y > 0 ? y * T * 0.52 + 0.034 * y * Math.max(0, 1 - u * 1.3) : y * T * 0.5) - groove - (z > 0.55 && y < 0.2 ? 0.008 * (z - 0.55) / 0.45 * (1 - u * 0.6) : 0)
    const depth = 0.068 * (1 - 0.42 * u)
    const Z = 0.018 + z * depth - (y < 0 ? 0.012 * -y : 0) + 0.02 * Math.max(0, u - 0.55)
    return [-0.043 + x * 0.092, Y, Z]
  }), mHati)

  // kerongkongan
  add('kerongkongan', taperTube(ESOPHAGUS.slice(1), () => 0.0065, 40, 10), mat('kerongkongan', C.kerongkongan, 'organ', { part: 'kerongkongan', roughness: 0.5 }))

  // lambung
  const mLambung = mat('lambung', C.lambung, 'organ', { organ: 'lambung', roughness: 0.5, map: tO })
  // lambung berbentuk huruf J: kubah (fundus) di kiri atas di bawah diafragma, badan turun, lalu bagian ujung (antrum) naik ke kanan menuju pilorus
  add('lambung', merge([
    warp(taperTube(STOMACH, (t) => (t < 0.1 ? 0.026 + 0.05 * t : t < 0.42 ? 0.031 : t < 0.8 ? 0.031 - 0.036 * (t - 0.42) : 0.0173 - 0.04 * (t - 0.8)), 72, 20), (x, y, z) => [x, y, 0.03 + (z - 0.03) * 0.78]),
    moved(blob([0.028, 0.029, 0.024]), [STOMACH[0][0], STOMACH[0][1] + 0.003, STOMACH[0][2]]), // kubah lambung (fundus) di bawah kubah kiri diafragma
  ]), mLambung)

  // pankreas: kepala dalam lengkung duodenum, badan dan ekor melintang di belakang lambung menuju limpa
  const rp = rng(11)
  const bumps = Array.from({ length: 40 }, () => rp())
  add('pankreas', merge([
    moved(blob([0.018, 0.021, 0.013], (n) => 0.0012 * Math.sin(n.x * 30 + n.y * 20)), [-0.03, 1.062, 0.008]), // kepala dalam lengkung duodenum
    moved(blob([0.006, 0.008, 0.007]), [-0.024, 1.048, 0.004]), // tonjolan kait (prosesus unsinatus)
    warp(taperTube([[-0.024, 1.07, 0.008], [-0.006, 1.08, 0.002], [0.022, 1.09, -0.012], [0.052, 1.102, -0.024], [0.078, 1.116, -0.034], [0.097, 1.13, -0.041]], (t) => (0.0125 - 0.0045 * t) * (1 + 0.12 * bumps[Math.floor(t * 39)]), 48, 12), (x, y, z) => [x, y, z]), // leher, badan, dan ekor sampai ke hilum limpa
  ]), mat('pankreas', C.pankreas, 'organ', { organ: 'pankreas', roughness: 0.7 }))

  // limpa
  add('limpa', moved(blob([0.022, 0.05, 0.035], (n) => (n.x < -0.3 ? -0.01 : 0)), [0.112, 1.15, -0.045], [0.3, -0.5, 0.2]), mat('limpa', C.limpa, 'organ', { organ: 'limpa', roughness: 0.4, map: tO }))

  // ginjal dan ureter
  const mGinjal = mat('ginjal', C.ginjal, 'organ', { organ: 'ginjal', roughness: 0.4, map: tO })
  const kid: THREE.BufferGeometry[] = []
  const ure: THREE.BufferGeometry[] = []
  for (const s of [1, -1] as const) {
    const y = KIDNEY_Y(s)
    // ginjal berbentuk kacang: sisi luar cembung, sisi dalam bertakik (hilum) yang menghadap ke tengah dan sedikit ke depan
    const rot = new THREE.Euler(0, s * 0.3, s * 0.18), kc = new THREE.Vector3(s * 0.066, y, -0.068)
    kid.push(moved(blob([0.029, 0.05, 0.018], (n) => (n.x * s < -0.5 && Math.abs(n.y) < 0.38 ? -0.011 * Math.min(1, (-n.x * s - 0.5) * 3) * (1 - Math.abs(n.y) / 0.38) : 0) - (n.x * s < -0.2 ? 0.003 * (1 - Math.abs(n.y)) : 0)), [kc.x, kc.y, kc.z], [rot.x, rot.y, rot.z]))
    const at = (lx: number, ly: number): V3 => { const q = new THREE.Vector3(s * lx, ly, 0).applyEuler(rot).add(kc); return [q.x, q.y, q.z] }
    const hil = at(-0.019, -0.004)
    // piala ginjal (pelvis renalis) mengumpulkan urine di hilum lalu menyempit menjadi ureter
    ure.push(taperTube([at(-0.006, 0.002), at(-0.016, -0.002), hil, [hil[0] - s * 0.006, hil[1] - 0.012, hil[2] + 0.003]], (t) => 0.0075 - 0.005 * t, 14, 10))
    // ureter turun di depan otot pinggang (psoas), di belakang dan di sisi dalam usus besar, menyilang pembuluh panggul, menyusuri dinding panggul, lalu masuk ke dasar belakang kandung kemih
    ure.push(taperTube([[hil[0] - s * 0.006, hil[1] - 0.012, hil[2] + 0.003], [s * 0.043, 1.0, -0.05], [s * 0.046, 0.955, -0.048], [s * 0.052, 0.928, -0.042], [s * 0.052, 0.905, -0.03], [s * 0.038, 0.892, -0.014], [s * 0.018, 0.889, -0.009]], () => 0.0024, 48, 6))
  }
  // uretra: pada laki-laki melewati prostat lalu masuk ke pangkal penis; pada perempuan pendek, lurus ke depan bawah menuju bukaan di vulva
  const uretraL = taperTube([[0, 0.883, 0.006], [0, 0.868, 0.004], [0, 0.856, 0.008], [0, 0.849, 0.02], [0, 0.853, 0.038], [0, 0.862, 0.052]], () => 0.0026, 24, 8)
  const uretraP = taperTube([[0, 0.882, 0.011], [0, 0.87, 0.021], [0, 0.858, 0.031]], (t) => 0.0028 - 0.0006 * t, 10, 8)
  add('ginjal', merge(kid), mGinjal)
  add('ureter', merge(ure), mat('ureter', '#e3c48c', 'organ', { part: 'ureter', roughness: 0.5 }))
  add('uretra-l', uretraL, mat('uretra-l', '#e3c48c', 'organ', { part: 'ureter', roughness: 0.5, sex: 'l' }))
  add('uretra-p', uretraP, mat('uretra-p', '#e3c48c', 'organ', { part: 'ureter', roughness: 0.5, sex: 'p' }))
  // kelenjar adrenal duduk seperti topi di kutub atas tiap ginjal
  add('adrenal', merge(([1, -1] as const).map((s) => moved(blob([0.015, 0.0095, 0.007], (n) => (n.y > 0.3 ? -0.002 : 0) - (n.x * s < -0.5 ? 0.003 : 0)), [s * 0.056, KIDNEY_Y(s) + 0.055, -0.06], [0, 0, s * -0.45]))), mat('adrenal', '#c98d4a', 'organ', { organ: 'adrenal', roughness: 0.6 }))

  // usus halus
  const mUsus = mat('usus-halus', C.usus, 'organ', { organ: 'usus-halus', roughness: 0.55, map: tO })
  add('duodenum', taperTube(DUODENUM, () => 0.01, 30, 10), mUsus)
  add('usus-halus', taperTube(smallIntestine(), () => 0.0105, 420, 10), mUsus)

  // usus besar
  const mUB = mat('usus-besar', C.ususBesar, 'organ', { organ: 'usus-besar', roughness: 0.55, map: tO })
  add('usus-besar', merge([
    taperTube(COLON, (t) => 0.02 * (1 + 0.14 * Math.abs(Math.sin(t * 64))), 190, 14),
    taperTube(RECTUM, (t) => 0.0145 + 0.002 * t, 16, 12),
  ]), mUB)
  // kolon sigmoid: lengkung berbentuk S di panggul kiri bawah, bisa dipilih sendiri
  add('kolon-sigmoid', taperTube(SIGMOID, (t) => (0.0195 - 0.005 * t) * (1 + 0.06 * Math.abs(Math.sin(t * 28))), 60, 14), mat('kolon-sigmoid', C.ususBesar, 'organ', { organ: 'kolon-sigmoid', roughness: 0.55, map: tO }))
  add('usus-buntu', taperTube([[-0.08, 0.95, 0.03], [-0.07, 0.93, 0.035], [-0.068, 0.915, 0.03]], (t) => 0.005 - 0.002 * t, 10, 8), mUB)

  // kandung kemih
  add('kandung-kemih', moved(blob([0.03, 0.026, 0.025], (n) => (n.y > 0.6 ? -0.006 : 0) + (n.y < -0.7 ? -0.004 : 0)), [0, 0.904, 0.008]), mat('kandung-kemih', C.kandung, 'organ', { organ: 'kandung-kemih', roughness: 0.35 }))

  // ================= REPRODUKSI =================
  // laki-laki: dua testis di dalam skrotum, epididimis di belakang tiap testis, vas deferens naik ke panggul, prostat di bawah kandung kemih, penis
  const rL = (key: string, color: string, extra: { alphaMul?: number } = {}) => mat(key, color, 'organ', { organ: key, roughness: 0.5, sex: 'l', ...extra })
  const rP = (key: string, color: string, extra: { alphaMul?: number } = {}) => mat(key, color, 'organ', { organ: key, roughness: 0.5, sex: 'p', ...extra })
  add('testis', merge(([1, -1] as const).map((s) => moved(blob([0.0115, 0.0165, 0.0125]), [s * 0.016, 0.818, 0.062], [0.15, 0, s * 0.12]))), rL('testis', '#e3aaa2'))
  add('epididimis', merge(([1, -1] as const).map((s) => taperTube([[s * 0.017, 0.834, 0.051], [s * 0.023, 0.828, 0.0455], [s * 0.025, 0.815, 0.0445], [s * 0.021, 0.801, 0.048]], (t) => 0.0052 - 0.002 * t, 14, 8))), rL('epididimis', '#c9877a'))
  // vas deferens: naik dalam korda spermatika ke lipat paha, masuk lewat kanal inguinal, melengkung di sisi panggul, lalu turun di belakang kandung kemih ke prostat
  add('vas-deferens', merge(([1, -1] as const).map((s) => taperTube([[s * 0.021, 0.801, 0.048], [s * 0.024, 0.825, 0.05], [s * 0.028, 0.853, 0.053], [s * 0.04, 0.878, 0.048], [s * 0.05, 0.893, 0.032], [s * 0.046, 0.9, 0.01], [s * 0.03, 0.902, -0.015], [s * 0.012, 0.891, -0.019], [s * 0.006, 0.879, -0.011], [s * 0.002, 0.871, 0.0]], () => 0.0017, 48, 6))), rL('vas-deferens', '#e6cfa4'))
  // prostat sebesar kenari, di bawah leher kandung kemih, di belakang tulang kemaluan, melingkari uretra
  add('prostat', moved(blob([0.0125, 0.0095, 0.009], (n) => (n.z > 0.6 ? -0.002 : 0) + (n.y > 0.7 ? -0.0015 : 0)), [0, 0.8695, 0.003]), rL('prostat', '#c47e6c'))
  // vesikula seminalis: dua kantong berlekuk di belakang kandung kemih, di atas prostat
  add('vesikula-seminalis', merge(([1, -1] as const).map((s) => taperTube([[s * 0.006, 0.874, -0.013], [s * 0.014, 0.881, -0.025], [s * 0.024, 0.888, -0.031], [s * 0.032, 0.894, -0.03]], (t) => 0.0045 * (1 + 0.18 * Math.sin(t * 28)) * (1 - 0.25 * t), 24, 8))), rL('vesikula-seminalis', '#d4a07c'))
  // kelenjar bulbouretral (Cowper): dua butir sebesar kacang hijau di bawah prostat
  add('kelenjar-bulbouretral', merge(([1, -1] as const).map((s) => moved(blob([0.0032, 0.003, 0.003]), [s * 0.0085, 0.8545, 0.002]))), rL('kelenjar-bulbouretral', '#c98f76'))
  add('penis', merge([taperTube([[0, 0.862, 0.052], [0, 0.868, 0.06], [0, 0.863, 0.07], [0, 0.846, 0.078], [0, 0.829, 0.08]], (t) => 0.0105 * Math.min(1, 0.55 + t * 3), 20, 14), moved(blob([0.0113, 0.012, 0.0115]), [0, 0.823, 0.081])]), rL('penis', '#d49c88'))
  add('skrotum', moved(blob([0.031, 0.026, 0.022], (n) => (n.y > 0.5 ? -0.006 : 0) + 0.002 * Math.sin(n.x * 30)), [0, 0.818, 0.062]), rL('skrotum', '#c58b78', { alphaMul: 0.45 }))
  // perempuan: dua ovarium di dinding samping panggul, tuba falopi menjangkau dari rahim, rahim di atas dan belakang kandung kemih, leher rahim, vagina, vulva, kelenjar susu
  add('ovarium', merge(([1, -1] as const).map((s) => moved(blob([0.0135, 0.0075, 0.0085]), [s * 0.054, 0.924, -0.014], [0, s * 0.4, 0]))), rP('ovarium', '#e6b2c4'))
  add('tuba-falopi', merge(([1, -1] as const).flatMap((s) => [
    taperTube([[s * 0.019, 0.95, -0.012], [s * 0.034, 0.953, -0.01], [s * 0.054, 0.947, -0.006], [s * 0.066, 0.934, -0.012], [s * 0.062, 0.924, -0.022]], (t) => 0.0018 + 0.0022 * t, 30, 8),
    ...[-0.5, 0, 0.5].map((a) => taperTube([[s * 0.062, 0.924, -0.022], [s * (0.062 + 0.004 * a), 0.918 + 0.004 * a, -0.028]], () => 0.0011, 4, 5)),
  ])), rP('tuba-falopi', '#e79eac'))
  add('uterus', moved(blob([0.024, 0.027, 0.017], (n) => (n.y < -0.3 ? -0.012 * (-n.y - 0.3) * (1 - Math.abs(n.y)) : 0)), [0, 0.94, -0.016], [0.45, 0, 0]), rP('uterus', '#d67a89'))
  // leher rahim (serviks): bagian bawah rahim yang menonjol ke puncak vagina, dengan lubang kecil di tengah
  add('serviks', merge([taperTube([[0, 0.923, -0.021], [0, 0.912, -0.025], [0, 0.9, -0.028]], (t) => 0.009 - 0.0012 * t, 10, 16), moved(new THREE.TorusGeometry(0.0045, 0.0018, 6, 16), [0, 0.8995, -0.028], [Math.PI / 2 + 0.3, 0, 0])]), rP('serviks', '#c96a7c'))
  // vagina: saluran berotot dari leher rahim, miring ke depan bawah, bermuara di vulva
  add('vagina', taperTube([[0, 0.9015, -0.027], [0, 0.888, -0.017], [0, 0.872, -0.005], [0, 0.857, 0.009], [0, 0.846, 0.02]], (t) => 0.0092 - 0.002 * t, 20, 12), rP('vagina', '#e296a3'))
  // vulva (alat kelamin luar perempuan), digambarkan sederhana secara ilmiah: bibir luar, bibir dalam, klitoris, bukaan uretra, dan bukaan vagina
  {
    const C = (t: number): V3 => [0, 0.866 - 0.026 * t - 0.004 * t * t, 0.058 - 0.044 * t]
    const g: THREE.BufferGeometry[] = []
    for (const s of [1, -1] as const) {
      const ptsO: V3[] = [], ptsI: V3[] = []
      for (let i = 0; i <= 8; i++) { const t = i / 8, c = C(t), w = Math.sin(Math.PI * (0.08 + 0.84 * t)); ptsO.push([s * (0.004 + 0.009 * w), c[1] - 0.002, c[2]]); ptsI.push([s * (0.0015 + 0.0042 * w), c[1] - 0.001, c[2]]) }
      g.push(taperTube(ptsO, (t) => 0.0042 * Math.sin(Math.PI * (0.1 + 0.8 * t)) + 0.0012, 24, 10))
      g.push(taperTube(ptsI.slice(2, 8), (t) => 0.0016 * Math.sin(Math.PI * (0.1 + 0.8 * t)) + 0.0007, 16, 8))
    }
    add('vulva', merge(g), rP('vulva', '#d99a96'))
    add('vulva-dalam', merge([moved(blob([0.0024, 0.0022, 0.0024]), C(0.18)), moved(blob([0.0012, 0.0009, 0.0012]), C(0.36)), moved(blob([0.0045, 0.0016, 0.0062]), C(0.66))]), mat('vulva-dalam', '#9e4f58', 'organ', { organ: 'vulva', roughness: 0.6, sex: 'p' }))
  }
  // kelenjar susu: jaringan kelenjar berbentuk kubah dengan 15 sampai 20 lobus memancar, saluran susu yang menyatu ke puting, dikelilingi lemak
  add('kelenjar-susu', merge(([1, -1] as const).flatMap((s) => {
    const cx = s * 0.062, cy = 1.302
    const g: THREE.BufferGeometry[] = [moved(blob([0.034, 0.032, 0.0135], (n) => {
      const a = Math.atan2(n.y, n.x)
      return n.z > 0 ? 0.0016 * Math.cos(a * 16) * Math.min(1, Math.hypot(n.x, n.y) * 1.6) * (1 - Math.max(0, 1 - Math.hypot(n.x, n.y) * 3)) : -0.004 * n.z * n.z
    }, 40, 26), [cx, cy, 0.089])]
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.push(taperTube([[cx + Math.cos(a) * 0.022, cy + Math.sin(a) * 0.02, 0.098], [cx + Math.cos(a) * 0.011, cy + Math.sin(a) * 0.01, 0.1015], [cx, cy, 0.1035]], (t) => 0.0012 + 0.0006 * t, 8, 5)) }
    g.push(moved(blob([0.004, 0.004, 0.003]), [cx, cy, 0.1035]))
    return g
  })), rP('kelenjar-susu', '#f0c6a4'))

  yield { teks: 'Menyusun pembuluh darah dan saraf', parts }
  // ================= PEMBULUH DARAH =================
  const mArteri = mat('arteri', C.arteri, 'pembuluh', { part: 'pembuluh', roughness: 0.35, emissive: '#3a0000' })
  const mVena = mat('vena', C.vena, 'pembuluh', { part: 'pembuluh', roughness: 0.35, emissive: '#00103a' })
  const art: THREE.BufferGeometry[] = []
  const ven: THREE.BufferGeometry[] = []
  // pembuluh utama punya bahan sendiri supaya bisa diklik
  const NAMED: [string, RegExp, 'arteri' | 'vena'][] = [['aorta', /^aorta$/, 'arteri'], ['vena-kava', /^vena-cava$/, 'vena'], ['arteri-karotis', /^karotis-/, 'arteri'], ['arteri-pulmonalis', /^pulmo-a-/, 'vena'], ['vena-porta', /^porta/, 'vena'], ['arteri-femoralis', /^kaki-a-/, 'arteri']]
  const named: Record<string, THREE.BufferGeometry[]> = {}
  for (const p of bloodPaths()) {
    // pembuluh tungkai dan lengan dibuat lebih ramping dan mengecil ke ujung, supaya tidak tampak seperti tali tebal
    const big = /^(aorta|vena-cava|pulmo|porta|karotis|jugularis|renalis)/.test(p.id)
    const limb = /^(lengan|kaki|tibialis|radialis|ulnaris|peroneus|safena|basilika|sefalika|tungkai|jari|profunda|sirkumfleksa)/.test(p.id)
    const k = big ? 1 : 0.7
    const g = taperTube(p.pts, (t) => p.r * k * (limb ? 1 - 0.35 * t : 1), Math.max(12, p.pts.length * 8), 8)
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
  const NERVES: [string, RegExp][] = [['sumsum-tulang-belakang', /^sumsum/], ['cauda-equina', /^cauda-/], ['saraf-optik', /^optik-/], ['saraf-vagus', /^vagus-/], ['pleksus-brakialis', /^pleksus-/], ['saraf-skiatik', /^kaki-/]]
  const nNamed: Record<string, THREE.BufferGeometry[]> = {}
  for (const p of nervePaths()) {
    const g = taperTube(p.pts, (t) => p.r * (1 - (p.taper ?? 0) * Math.max(0, (t - 0.75) / 0.25)), Math.max(10, p.pts.length * 8), 6)
    const hit = NERVES.find(([, re]) => re.test(p.id))
    if (hit) (nNamed[hit[0]] ??= []).push(g)
    else nv.push(g)
  }
  add('saraf', merge(nv), mSaraf, { order: 1 })
  // cauda equina bagian dari sumsum tulang belakang, tetapi berwarna lebih pucat supaya peralihannya terbaca
  for (const [id] of NERVES) add(id, merge(nNamed[id]), id === 'cauda-equina' ? mat(id, '#f4f1ea', 'saraf', { organ: 'sumsum-tulang-belakang', roughness: 0.45, emissive: '#2a2824' }) : mat(id, '#f5cf55', 'saraf', { organ: id, roughness: 0.4, emissive: '#5a4200' }), { order: 1 })

  _parts = parts
  return parts
}

export const COLORS = C
