export type LayerId = 'kulit' | 'otot' | 'tulang' | 'organ' | 'pembuluh' | 'saraf'
export type SystemId = 'rangka' | 'otot' | 'saraf' | 'peredaran' | 'pernapasan' | 'pencernaan' | 'kemih' | 'endokrin' | 'reproduksi' | 'limfatik' | 'indra'
/** Model yang ditampilkan: laki-laki (l) atau perempuan (p). */
export type Sex = 'l' | 'p'
export const SEX_NAMA: Record<Sex, string> = { l: 'laki-laki', p: 'perempuan' }

export const LAYERS: { id: LayerId; nama: string; warna: string; urut: number }[] = [
  { id: 'kulit', nama: 'Kulit', warna: '#e0a98a', urut: 6 },
  { id: 'otot', nama: 'Otot', warna: '#c4453f', urut: 5 },
  { id: 'tulang', nama: 'Tulang', warna: '#e8dcc4', urut: 4 },
  { id: 'organ', nama: 'Organ dalam', warna: '#d9776a', urut: 3 },
  { id: 'pembuluh', nama: 'Pembuluh darah', warna: '#d93b3b', urut: 2 },
  { id: 'saraf', nama: 'Saraf', warna: '#f2c94c', urut: 1 },
]
