// Titik tempat garis label menempel. Diletakkan di permukaan organ yang menghadap keluar,
// dicek dengan perender pemeriksa supaya tepat di organnya.
import type { V3 } from './geo.ts'

export const LABEL_AT: Record<string, V3> = {
  kulit: [-0.09, 1.2, 0.077],
  bisep: [0.226, 1.29, 0.066],
  femur: [0.108, 0.72, 0.024],
  ginjal: [0.088, 1.085, -0.066],
  paru: [-0.085, 1.34, 0.06],
  mata: [0.0295, 1.638, 0.08],
  'tulang-belakang': [0, 1.2, -0.09],
  rusuk: [0.125, 1.29, 0.03],
  'usus-besar': [0.03, 1.041, 0.094],
  'usus-halus': [-0.03, 0.985, 0.055],
  tengkorak: [0.05, 1.72, 0.017],
  otak: [0.0, 1.72, 0.0],
  diafragma: [0.075, 1.18, 0.04],
  hati: [-0.085, 1.13, 0.08],
  lambung: [0.08, 1.11, 0.066],
  jantung: [0.03, 1.29, 0.075],
  pankreas: [-0.026, 1.058, 0.016],
  limpa: [0.13, 1.15, -0.04],
  tiroid: [0.0135, 1.478, 0.043],
  'kandung-kemih': [0, 0.905, 0.032],
  testis: [0.022, 0.815, 0.07],
  epididimis: [0.025, 0.818, 0.047],
  'vas-deferens': [0.049, 0.9, 0.052],
  prostat: [0.012, 0.872, 0.022],
  penis: [0, 0.845, 0.088],
  skrotum: [-0.026, 0.82, 0.07],
  ovarium: [0.066, 0.924, -0.012],
  'tuba-falopi': [0.045, 0.953, -0.006],
  uterus: [0, 0.948, 0.0],
  vagina: [0, 0.872, -0.002],
  'kelenjar-susu': [0.08, 1.31, 0.1],
}

export const EXTRA_AT: Record<string, V3> = {
  // arteri femoralis di paha kiri, vena femoralis di paha kanan, supaya warnanya tidak tertukar
  'x-arteri': [0.083, 0.68, 0.032],
  'x-vena': [-0.101, 0.68, 0.006],
  'x-sumsum': [0, 1.28, -0.1],
  'x-hipofisis': [0, 1.621, 0.02],
  'x-adrenal': [0.062, 1.142, -0.058],
}

/** Organ yang letaknya dalam; label tampil bila titiknya tidak terhalang, dari arah mana pun. */
export const DEEP = ['ginjal', 'pankreas', 'kandung-kemih', 'prostat', 'uterus', 'vagina', 'tuba-falopi', 'ovarium', 'epididimis']
