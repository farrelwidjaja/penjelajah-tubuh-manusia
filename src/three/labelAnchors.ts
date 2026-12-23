// Titik tempat garis label menempel. Diletakkan di permukaan organ yang menghadap keluar,
// dicek dengan perender pemeriksa supaya tepat di organnya.
import type { V3 } from './geo.ts'

export const LABEL_AT: Record<string, V3> = {
  vulva: [0.0147, 0.856, 0.0504],
  serviks: [0, 0.912, -0.0342],
  'kelenjar-bulbouretral': [0.0107, 0.8527, -0.0002],
  'vesikula-seminalis': [0.0253, 0.888, -0.0352],
  pineal: [0, 1.6754, -0.0345],
  hipotalamus: [0.002, 1.649, 0.013],
  kulit: [-0.09, 1.2, 0.077],
  bisep: [0.226, 1.29, 0.066],
  femur: [0.108, 0.72, 0.024],
  ginjal: [0.0942, 1.096, -0.0693],
  paru: [-0.085, 1.34, 0.06],
  mata: [0.0318, 1.638, 0.0782],
  'tulang-belakang': [0, 1.0603, -0.0369],
  rusuk: [0.125, 1.29, 0.03],
  'usus-besar': [-0.095, 1.005, 0.0535],
  'kolon-sigmoid': [0.0772, 0.9367, 0.0493],
  'usus-halus': [-0.03, 0.985, 0.055],
  tengkorak: [0.05, 1.72, 0.017],
  otak: [0.01, 1.7168, 0.0074],
  diafragma: [0.03, 1.205, 0.0518],
  hati: [-0.0824, 1.14, 0.0722],
  lambung: [0.045, 1.0937, 0.0607],
  jantung: [0.03, 1.29, 0.075],
  pankreas: [-0.0268, 1.0737, 0.0181],
  limpa: [0.1339, 1.15, -0.0384],
  tiroid: [0.0135, 1.478, 0.043],
  'kandung-kemih': [0, 0.905, 0.032],
  testis: [0.022, 0.815, 0.07],
  epididimis: [0.028, 0.815, 0.0415],
  'vas-deferens': [0.049, 0.9, 0.052],
  prostat: [0.011, 0.873, 0.006],
  penis: [0, 0.845, 0.088],
  skrotum: [-0.026, 0.82, 0.07],
  ovarium: [0.066, 0.924, -0.012],
  'tuba-falopi': [0.045, 0.953, -0.006],
  uterus: [0, 0.948, 0.0],
  vagina: [0.0044, 0.8465, 0.0213],
  'kelenjar-susu': [0.08, 1.31, 0.1],
  'ruas-leher': [0.004, 1.467, -0.077],
  'ruas-dada': [0.004, 1.272, -0.1301],
  'ruas-pinggang': [0, 1.05, -0.0969],
  sternum: [0, 1.34, 0.1005],
  'klavikula': [0.09, 1.4539, 0.0722],
  'skapula': [0.11, 1.36, -0.0823],
  'humerus': [0.261, 1.181, -0.022],
  'radius': [0.3142, 1.02, 0.0113],
  'tulang-tangan': [0.3343, 0.84, 0.0342],
  'ibu-jari': [0.366, 0.855, 0.0627],
  'ulna': [-0.2807, 1.02, -0.0135],
  'panggul': [0.0935, 0.988, -0.0185],
  'patela': [0.113, 0.51, 0.03],
  'tibia': [-0.099, 0.35, 0.006],
  'fibula': [0.124, 0.33, -0.0105],
  'trisep': [0.258, 1.251, -0.065],
  'deltoid': [0.1929, 1.4236, 0.0401],
  'pektoralis': [0.075, 1.35, 0.0953],
  'otot-perut': [0.028, 1.1, 0.0835],
  'latisimus': [0.1, 1.17, -0.0643],
  'gluteus': [0.08, 0.93, -0.086],
  'kuadrisep': [0.1097, 0.72, 0.0938],
  'hamstring': [0.1046, 0.7, -0.0912],
  'betis': [0.1214, 0.38, -0.0746],
  'aorta': [0.019, 1.171, -0.039],
  'arteri-karotis': [0.026, 1.55, 0.0188],
  'arteri-pulmonalis': [0.026, 1.36, 0.0726],
  // di ujung vena porta yang masuk ke hilum hati (sisi kanan tubuh), bukan di pangkalnya dekat vena kava dan aorta
  'vena-porta': [-0.052, 1.129, 0.008],
  'arteri-femoralis': [0.083, 0.7, 0.033],
  'sumsum-tulang-belakang': [0, 1.21, -0.1051],
  'saraf-optik': [0.012, 1.641, 0.037],
  'saraf-vagus': [0.0232, 1.36, -0.0085],
  'pleksus-brakialis': [0.0787, 1.4218, -0.0274],
  'saraf-skiatik': [0.0935, 0.79, -0.0466],
  'lobus-frontal': [0.046, 1.692, 0.069],
  'lobus-parietal': [0.066, 1.7, 0.026],
  'lobus-temporal': [0.0586, 1.6563, -0.0013],
  'lobus-oksipital': [0.042, 1.692, -0.082],
  'batang-otak': [0.0134, 1.62, -0.02],
  'serebelum': [0.029, 1.631, -0.0667],
  'trakea': [0, 1.515, 0.0381],
  'bronkus': [0.028, 1.362, 0.018],
  'serambi-kanan': [0.015, 1.322, 0.071],
  'serambi-kiri': [0.051, 1.334, 0.0618],
  'bilik-kanan': [0.037, 1.284, 0.073],
  'bilik-kiri': [0.058, 1.278, 0.062],
  'katup-jantung': [0.017, 1.332, 0.054],
  'vena-kava': [-0.021, 1.256, 0.016],
  'paratiroid': [0.0201, 1.486, 0.0259],
  'adrenal': [0.0582, 1.1527, -0.0655],
  'kelenjar-getah-bening': [0.145, 1.355, 0.006],
  'timus': [0.0085, 1.395, 0.0766],
  'tonsil': [0.0309, 1.589, 0.0357],
  'telinga': [0.0774, 1.645, -0.008],
  'hidung': [0, 1.626, 0.1035],
  'lidah': [0, 1.5935, 0.068],
  hipofisis: [0.0035, 1.6361, 0.0166],
}

/** Titik cadangan di sisi belakang atau samping, untuk label yang juga perlu terlihat dari arah lain. */
export const LABEL_ALT: Record<string, V3[]> = {
  ginjal: [[0.075, 1.105, -0.087]],
  bisep: [[0.2575, 1.27, 0.043]],
  diafragma: [[0.1018, 1.18, 0]],
  'serambi-kiri': [[0.0263, 1.3325, 0.0036]],
  serviks: [[0.0086, 0.912, -0.0224]],
  'kelenjar-bulbouretral': [[0.012, 0.8534, 0.0027]],
  vagina: [[0.0081, 0.875, -0.0038]],
  paru: [[-0.0835, 1.3, -0.0677]],
  trakea: [[0, 1.5, 0.0183]],
  aorta: [[0.0147, 1.2, -0.0584]],
  limpa: [[0.1242, 1.15, -0.0755]],
  hati: [[-0.0904, 1.14, -0.0347]],
  'vena-kava': [[-0.021, 1.2, -0.0247]],
  lambung: [[0.0698, 1.13, 0.0086]],
}

/** Label anggota gerak yang punya kembaran di sisi tubuh seberang. Bila garis penunjuknya terdesak melintang badan
 *  (misalnya sisi kanan layar ponsel tertutup tombol kamera), label pindah ke kembarannya. */
export const MIRROR = new Set(['klavikula', 'skapula', 'humerus', 'radius', 'ulna', 'tulang-tangan', 'patela', 'tibia', 'fibula', 'trisep', 'deltoid', 'kuadrisep', 'hamstring', 'betis', 'mata', 'telinga'])
for (const id of MIRROR) {
  const a = LABEL_AT[id]
  if (a && !LABEL_ALT[id]) LABEL_ALT[id] = [[-a[0], a[1], a[2]]]
}

export const EXTRA_AT: Record<string, V3> = {
  // arteri femoralis di paha kiri, vena femoralis di paha kanan, supaya warnanya tidak tertukar
  'x-arteri': [0.083, 0.68, 0.032],
  'x-vena': [-0.101, 0.68, 0.006],
}

/** Organ yang letaknya dalam; label tampil bila titiknya tidak terhalang, dari arah mana pun. */
/** Batas arah hadap per label (bawaan -0.12). Lobus otak dan batang otak hanya diberi label bila sisinya benar-benar menghadap kamera,
 *  supaya titiknya tidak jatuh di mata, hidung, atau dagu saat kepala dilihat dari depan. */
export const FACE_MIN: Record<string, number> = { 'lobus-frontal': 0.25, 'lobus-parietal': 0.2, 'lobus-temporal': 0.45, 'lobus-oksipital': 0.25, 'batang-otak': 0.5, serebelum: 0.2 }

export const DEEP = ['ginjal', 'pankreas', 'kandung-kemih', 'prostat', 'uterus', 'vagina', 'tuba-falopi', 'ovarium', 'epididimis', 'adrenal', 'hipofisis', 'paratiroid', 'vena-kava', 'aorta', 'vena-porta', 'sumsum-tulang-belakang', 'batang-otak', 'katup-jantung', 'serambi-kiri', 'telinga', 'hidung', 'lidah', 'tonsil', 'timus', 'saraf-optik', 'saraf-vagus', 'trakea', 'bronkus', 'ruas-leher', 'ruas-dada', 'ruas-pinggang', 'kelenjar-getah-bening']

/** Arah hadap yang ditetapkan untuk label organ pipih; dari belakang labelnya disembunyikan. */
export const FACE_DIR: Record<string, [number, number, number]> = {
  sternum: [0, 0.2, 1],
  // saraf optik berjalan dari bola mata ke belakang; dari belakang kepala ia tertutup otak, jadi labelnya hanya dari depan atau samping
  'saraf-optik': [0, 0, 1],
  // diafragma dilihat dari belakang tertutup hati, ginjal, dan lambung; dari sana bagian yang tampak mudah dikira hati,
  // jadi labelnya hanya diberi dari depan atau samping (misalnya di pencarian Ginjal yang dilihat dari belakang)
  diafragma: [0, 0.2, 1],
  // otot depan hanya diberi label bila tubuh dilihat dari depan atau samping depan, otot belakang hanya dari belakang
  pektoralis: [0, 0.1, 1], 'otot-perut': [0, 0, 1], kuadrisep: [0, 0, 1],
  latisimus: [0, 0, -1], gluteus: [0, 0, -1], hamstring: [0, 0, -1], betis: [0, 0, -1], trisep: [0, 0, -1],
  // organ wajah menghadap depan: dari belakang kepala labelnya tidak ditampilkan walau kepala tembus pandang
  mata: [0, 0, 1], hidung: [0, 0, 1], lidah: [0, 0, 1],
}
