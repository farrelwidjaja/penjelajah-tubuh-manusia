// Tahap perjalanan makanan untuk animasi sistem pencernaan.
export const DIGEST_STAGES = [
  { id: 'mulut', nama: 'Mulut', waktu: 'sekitar 5 sampai 30 detik', teks: 'Gigi mengunyah, air liur mulai mencerna zat tepung.' },
  { id: 'kerongkongan', nama: 'Kerongkongan', waktu: 'sekitar 5 sampai 10 detik', teks: 'Gerak meremas bergelombang mendorong makanan turun.' },
  { id: 'lambung', nama: 'Lambung', waktu: 'sekitar 2 sampai 4 jam', teks: 'Makanan diaduk dengan asam lambung menjadi bubur.' },
  { id: 'usus-halus', nama: 'Usus halus', waktu: 'sekitar 2 sampai 6 jam', teks: 'Zat makanan diserap ke darah lewat jutaan vili.' },
  { id: 'usus-besar', nama: 'Usus besar', waktu: 'sekitar 12 sampai 48 jam', teks: 'Air diserap kembali, sisa makanan menjadi tinja.' },
] as const
