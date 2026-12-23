import type { LayerId, SystemId, Sex } from './types.ts'
import { keepUnits } from '../lib/text.ts'

export type SystemInfo = {
  id: SystemId
  nama: string
  ringkas: string
  organ: string[]
  /** Lapisan yang dinyalakan saat sistem dipilih. */
  lapisan: LayerId[]
  /** Komponen animasi yang muncul di panel sistem. */
  animasi?: 'darah' | 'napas' | 'cerna' | 'saraf' | 'limfa' | 'indra'
  /** Kelompok bagian non-organ yang ikut disorot. */
  bagian: string[]
}

export const SYSTEMS: SystemInfo[] = [
  {
    id: 'rangka', nama: 'Rangka',
    ringkas: 'Kerangka tubuh dari 206 tulang pada orang dewasa. Menopang tubuh, melindungi organ, menjadi tempat menempel otot, dan sumsumnya membuat sel darah.',
    organ: ['tengkorak', 'tulang-belakang', 'ruas-leher', 'ruas-dada', 'ruas-pinggang', 'rusuk', 'sternum', 'klavikula', 'skapula', 'humerus', 'radius', 'ulna', 'tulang-tangan', 'panggul', 'femur', 'patela', 'tibia', 'fibula'], lapisan: ['tulang'], bagian: ['tulang'],
  },
  {
    id: 'otot', nama: 'Otot',
    ringkas: 'Lebih dari 600 otot rangka yang menarik tulang supaya kita bisa bergerak. Otot selalu bekerja berpasangan karena hanya bisa menarik, tidak bisa mendorong.',
    organ: ['bisep', 'trisep', 'deltoid', 'pektoralis', 'otot-perut', 'latisimus', 'gluteus', 'kuadrisep', 'hamstring', 'betis', 'diafragma'], lapisan: ['otot'], bagian: ['otot'],
  },
  {
    id: 'saraf', nama: 'Saraf',
    ringkas: 'Jaringan kabel sinyal tubuh. Otak dan sumsum tulang belakang menjadi pusatnya, saraf tepi menjangkau sampai ujung jari. Sinyal bisa melaju lebih dari 100 meter per detik.',
    organ: ['otak', 'lobus-frontal', 'lobus-parietal', 'lobus-temporal', 'lobus-oksipital', 'serebelum', 'batang-otak', 'sumsum-tulang-belakang', 'saraf-optik', 'saraf-vagus', 'pleksus-brakialis', 'saraf-skiatik', 'mata'], lapisan: ['saraf', 'organ'], animasi: 'saraf', bagian: ['saraf'],
  },
  {
    id: 'peredaran', nama: 'Peredaran darah',
    ringkas: 'Jantung memompa darah lewat arteri ke seluruh tubuh, lalu darah kembali lewat vena. Arteri membawa darah menjauhi jantung dan berdinding tebal berotot, vena membawa darah kembali dan punya katup supaya tidak mengalir mundur. Orang dewasa punya sekitar 5 liter darah yang berputar penuh kira-kira sekali per menit saat istirahat.',
    organ: ['jantung', 'serambi-kanan', 'serambi-kiri', 'bilik-kanan', 'bilik-kiri', 'katup-jantung', 'aorta', 'vena-kava', 'arteri-karotis', 'arteri-pulmonalis', 'vena-porta', 'arteri-femoralis', 'limpa'], lapisan: ['pembuluh', 'organ'], animasi: 'darah', bagian: ['pembuluh'],
  },
  {
    id: 'pernapasan', nama: 'Pernapasan',
    ringkas: 'Hidung, tenggorokan, dan paru-paru bekerja sama memasukkan oksigen dan membuang karbon dioksida. Diafragma adalah otot penggeraknya.',
    organ: ['hidung', 'trakea', 'bronkus', 'paru', 'diafragma', 'rusuk'], lapisan: ['organ', 'tulang'], animasi: 'napas', bagian: [],
  },
  {
    id: 'pencernaan', nama: 'Pencernaan',
    ringkas: 'Saluran dari mulut sampai anus, panjangnya sekitar 9 meter bila dibentangkan. Di sepanjang saluran ini makanan dipecah menjadi zat yang bisa diserap darah. Hati dan pankreas menyumbang cairan pencerna.',
    organ: ['lidah', 'lambung', 'usus-halus', 'usus-besar', 'kolon-sigmoid', 'hati', 'pankreas', 'vena-porta'], lapisan: ['organ'], animasi: 'cerna', bagian: ['kerongkongan'],
  },
  {
    id: 'kemih', nama: 'Kemih',
    ringkas: 'Ginjal menyaring darah dan membuat urine, ureter mengalirkannya, kandung kemih menampung, lalu uretra mengeluarkannya.',
    organ: ['ginjal', 'kandung-kemih', 'adrenal'], lapisan: ['organ'], bagian: ['ureter'],
  },
  {
    id: 'endokrin', nama: 'Endokrin',
    ringkas: 'Kelenjar hipofisis, tiroid, adrenal, pankreas, dan kelenjar kelamin (ovarium atau testis) mengirim pesan kimia bernama hormon lewat darah. Pesannya lebih lambat dari saraf, tetapi efeknya bisa bertahan lama.',
    organ: ['hipotalamus', 'hipofisis', 'pineal', 'tiroid', 'paratiroid', 'timus', 'adrenal', 'pankreas', 'testis', 'ovarium'], lapisan: ['organ'], bagian: [],
  },
  {
    id: 'reproduksi', nama: 'Reproduksi',
    ringkas: 'Organ yang memungkinkan manusia memiliki keturunan. Isinya berbeda pada laki-laki dan perempuan. Testis membuat sperma, ovarium melepas sel telur, dan pada perempuan rahim menjadi tempat janin tumbuh.',
    organ: ['testis', 'epididimis', 'vas-deferens', 'vesikula-seminalis', 'prostat', 'kelenjar-bulbouretral', 'penis', 'skrotum', 'ovarium', 'tuba-falopi', 'uterus', 'serviks', 'vagina', 'vulva', 'kelenjar-susu'], lapisan: ['organ'], bagian: [],
  },
  {
    id: 'limfatik', nama: 'Limfatik',
    ringkas: 'Jaringan pembuluh dan kelenjar yang mengembalikan cairan jaringan ke darah dan menyaring kuman. Cairannya disebut limfa. Limfa tidak punya pompa sendiri, ia didorong oleh remasan otot saat kita bergerak, lalu bermuara ke vena di bawah tulang selangka kiri.',
    organ: ['kelenjar-getah-bening', 'limpa', 'timus', 'tonsil'], lapisan: ['organ', 'pembuluh'], animasi: 'limfa', bagian: ['limfa'],
  },
  {
    id: 'indra', nama: 'Indra',
    ringkas: 'Mata, telinga, hidung, lidah, dan kulit menangkap cahaya, suara, bau, rasa, dan sentuhan, lalu mengubahnya menjadi sinyal listrik yang dikirim lewat saraf ke otak. Otaklah yang menyusun sinyal itu menjadi apa yang kita lihat, dengar, cium, kecap, dan rasakan.',
    organ: ['mata', 'telinga', 'hidung', 'lidah', 'kulit', 'saraf-optik'], lapisan: ['organ', 'saraf'], animasi: 'indra', bagian: [],
  },
].map((s) => ({ ...s, ringkas: keepUnits(s.ringkas) })) as SystemInfo[]

export const SYSTEM_MAP = Object.fromEntries(SYSTEMS.map((s) => [s.id, s])) as Record<SystemId, SystemInfo>

export type TourStop = {
  id: string
  judul: string
  teks: string
  organ: string
  lapisan: LayerId[]
  xray?: boolean
  /** Model yang dipakai pemberhentian ini. */
  sex?: Sex
  /** Sistem yang labelnya didahulukan pada pemberhentian ini. */
  sistem?: SystemId
  /** Sudut kamera khusus bila bingkai organ terlalu sempit. */
  view?: { pusat: [number, number, number]; arah: [number, number, number]; ukuran: number }
  /** Hanya organ ini yang diberi label (pemberhentian tanpa sistem, misalnya Kulit). */
  labelHanya?: string[]
  /** Organ sistem ini yang tidak dibahas teks pemberhentiannya, jadi tidak diberi label. */
  labelTanpa?: string[]
}

export const TOUR: TourStop[] = ([
  { id: 'kulit', judul: 'Kulit, pelindung terluar', organ: 'kulit', lapisan: ['kulit', 'otot', 'tulang', 'organ', 'pembuluh', 'saraf'], labelHanya: ['kulit'],
    teks: 'Kita mulai dari luar. Kulit adalah organ terbesar, luasnya sekitar 2 m² pada orang dewasa. Ia menahan kuman, menjaga air tubuh, dan merasakan sentuhan.' },
  { id: 'otot', judul: 'Otot, mesin penggerak', organ: 'bisep', sistem: 'otot', lapisan: ['otot', 'tulang'], view: { pusat: [0.02, 0.88, 0.0], arah: [1, 0.08, 0.02], ukuran: 0.42 },
    teks: 'Kulit dikupas, tampaklah otot. Dari samping terlihat bisep di depan lengan atas yang menekuk siku, dan trisep di belakangnya yang meluruskan lengan. Otot hanya bisa menarik, jadi selalu bekerja berpasangan, seperti otot paha depan dan paha belakang, sementara otot bokong dan betis mendorong kita berjalan.' },
  { id: 'tulang', judul: 'Tulang, rangka penyangga', organ: 'femur', sistem: 'rangka', lapisan: ['tulang'], view: { pusat: [0, 0.88, 0.0], arah: [0.25, 0.06, 1], ukuran: 0.41 },
    teks: 'Di bawah otot ada 206 tulang. Tulang paha atau femur adalah yang terpanjang dan terkuat, sekitar seperempat tinggi badan.' },
  { id: 'jantung', judul: 'Jantung, pompa tanpa henti', organ: 'jantung', sistem: 'peredaran', lapisan: ['tulang', 'organ', 'pembuluh'], xray: true, view: { pusat: [0.01, 1.25, 0.01], arah: [0.25, 0.08, 1], ukuran: 0.215 }, labelTanpa: ['limpa'],
    teks: 'Di balik tulang rusuk, jantung seberat sekitar 300 gram berdetak sekitar 100.000 kali sehari. Lihat aliran merah keluar dan biru kembali.' },
  { id: 'paru', judul: 'Paru-paru, pertukaran udara', organ: 'paru', sistem: 'pernapasan', lapisan: ['tulang', 'organ'], xray: true, view: { pusat: [0, 1.25, 0.01], arah: [0.25, 0.08, 1], ukuran: 0.215 },
    teks: 'Paru-paru menampung sekitar 300 juta alveoli, kantong udara mungil tempat oksigen masuk ke darah. Diafragma di bawahnya menjadi penggeraknya.' },
  { id: 'otak', judul: 'Otak, pusat kendali', organ: 'otak', sistem: 'saraf', lapisan: ['organ', 'saraf'], view: { pusat: [0, 1.6, 0.0], arah: [0.55, 0.12, 1], ukuran: 0.1 }, labelTanpa: ['mata'],
    teks: 'Otak seberat sekitar 1,4 kg berisi sekitar 86 miliar sel saraf. Dari sini perintah dikirim lewat sumsum tulang belakang ke seluruh tubuh.' },
  { id: 'cerna', judul: 'Pencernaan, perjalanan makanan', organ: 'usus-halus', sistem: 'pencernaan', lapisan: ['tulang', 'organ'], xray: true, view: { pusat: [0, 1.17, 0.03], arah: [0.25, 0.08, 1], ukuran: 0.235 },
    teks: 'Makanan melewati lambung, lalu usus halus sepanjang sekitar 6 meter yang menyerap zat makanan, kemudian usus besar yang menyerap air.' },
  { id: 'ginjal', judul: 'Ginjal, saringan darah', organ: 'ginjal', sistem: 'kemih', lapisan: ['tulang', 'organ', 'pembuluh'], xray: true, view: { pusat: [0, 1.24, -0.05], arah: [-0.35, 0.12, -1], ukuran: 0.215 },
    teks: 'Dari belakang tampak dua ginjal. Setiap hari keduanya menyaring sekitar 180 liter cairan dan hanya membuang sekitar 1 sampai 2 liter sebagai urine.' },
  { id: 'repro-l', judul: 'Reproduksi laki-laki', organ: 'testis', sex: 'l', sistem: 'reproduksi', lapisan: ['tulang', 'organ'], xray: true, view: { pusat: [0, 0.93, 0.02], arah: [0.4, 0.1, 1], ukuran: 0.14 },
    teks: 'Pada model laki-laki, testis di dalam skrotum membuat sperma dan hormon testosteron. Sperma dimatangkan di epididimis, lalu dibawa vas deferens naik ke dalam panggul.' },
  { id: 'repro-p', judul: 'Reproduksi perempuan', organ: 'uterus', sex: 'p', sistem: 'reproduksi', lapisan: ['tulang', 'organ'], xray: true, view: { pusat: [0, 0.94, 0.0], arah: [0.4, 0.12, 1], ukuran: 0.14 },
    teks: 'Pada model perempuan, ovarium melepas satu sel telur di setiap siklus. Tuba falopi menangkapnya, dan rahim menjadi tempat janin tumbuh bila terjadi kehamilan.' },
  { id: 'panggul', judul: 'Panggul laki-laki dan perempuan', organ: 'panggul', sex: 'p', sistem: 'rangka', lapisan: ['tulang'], view: { pusat: [0, 0.95, 0.0], arah: [0, 0.15, 1], ukuran: 0.15 },
    teks: 'Panggul perempuan rata-rata lebih lebar dan rongganya lebih bulat untuk jalan lahir. Ganti model dengan sakelar untuk membandingkannya dengan panggul laki-laki.' },
  { id: 'limfatik', judul: 'Limfatik, penyaring dan penjaga', organ: 'kelenjar-getah-bening', sistem: 'limfatik', lapisan: ['organ', 'pembuluh'], view: { pusat: [0, 0.9, 0.0], arah: [0.3, 0.08, 1], ukuran: 0.41 },
    teks: 'Sistem limfatik mengembalikan cairan jaringan ke darah. Sekitar 500 sampai 700 kelenjar getah bening menyaring kuman di sepanjang jalannya.' },
  { id: 'indra', judul: 'Indra pendengaran', organ: 'telinga', sistem: 'indra', lapisan: ['organ', 'saraf'], view: { pusat: [0.02, 1.6, 0.0], arah: [1, 0.15, 0.5], ukuran: 0.075 }, labelTanpa: ['saraf-optik'],
    teks: 'Telinga mengubah getaran suara menjadi sinyal listrik. Rumah siput di telinga dalam berisi ribuan sel rambut halus yang tidak tumbuh kembali bila rusak.' },
  { id: 'endokrin', judul: 'Hipofisis, kelenjar induk', organ: 'hipofisis', sistem: 'endokrin', lapisan: ['organ'], view: { pusat: [0, 1.6, 0.0], arah: [0.8, 0.1, 0.6], ukuran: 0.075 },
    teks: 'Kelenjar sebesar kacang di dasar otak ini memerintah kelenjar lain lewat hormon, sehingga dijuluki kelenjar induk.' },
] as TourStop[]).map((t) => ({ ...t, teks: keepUnits(t.teks) }))

export type Soal = { tanya: string; pilihan: string[]; benar: number; alasan: string }

export const QUIZ: Soal[] = [
  { tanya: 'Berapa jumlah tulang pada orang dewasa?', pilihan: ['106', '206', '306', '360'], benar: 1,
    alasan: 'Orang dewasa punya 206 tulang. Bayi lahir dengan lebih banyak tulang, sebagian lalu menyatu.' },
  { tanya: 'Kira-kira berapa kali jantung berdetak dalam sehari?', pilihan: ['Sekitar 10.000 kali', 'Sekitar 1 juta kali', 'Sekitar 100.000 kali', 'Sekitar 1.000 kali'], benar: 2,
    alasan: 'Dengan sekitar 70 detak per menit, jantung berdetak sekitar 100.000 kali sehari.' },
  { tanya: 'Organ apa yang terbesar di tubuh manusia?', pilihan: ['Hati', 'Kulit', 'Paru-paru', 'Usus halus'], benar: 1,
    alasan: 'Kulit adalah organ terbesar, luasnya sekitar 2 m². Hati adalah organ dalam terbesar.' },
  { tanya: 'Di mana oksigen berpindah dari udara ke darah?', pilihan: ['Di lambung', 'Di trakea', 'Di jantung', 'Di alveoli paru-paru'], benar: 3,
    alasan: 'Pertukaran gas terjadi di alveoli, sekitar 300 juta kantong udara mungil di paru-paru.' },
  { tanya: 'Berapa panjang usus halus bila dibentangkan?', pilihan: ['Sekitar 60 cm', 'Sekitar 6 meter', 'Sekitar 1,5 meter', 'Sekitar 15 meter'], benar: 1,
    alasan: 'Usus halus panjangnya sekitar 6 meter. Usus besar justru lebih pendek, sekitar 1,5 meter.' },
  { tanya: 'Apa tugas utama ginjal?', pilihan: ['Menyaring darah dan membuat urine', 'Memompa darah ke seluruh tubuh', 'Membuat empedu untuk mencerna lemak', 'Mencerna protein di dalam perut'], benar: 0,
    alasan: 'Ginjal menyaring sekitar 180 liter cairan per hari dan mengeluarkan sisanya sebagai urine.' },
  { tanya: 'Otot apa yang menjadi penggerak utama pernapasan?', pilihan: ['Bisep', 'Otot perut', 'Diafragma', 'Otot jantung'], benar: 2,
    alasan: 'Diafragma, otot berbentuk kubah di bawah paru-paru, turun saat kita menarik napas.' },
  { tanya: 'Kenapa otot bekerja berpasangan, seperti bisep dan trisep?', pilihan: ['Supaya otot lebih cepat lelah saat dipakai', 'Karena otot hanya bisa menarik, tidak bisa mendorong', 'Karena satu otot selalu menjadi cadangan', 'Supaya tulang tidak mudah patah saat bergerak'], benar: 1,
    alasan: 'Otot hanya bisa memendek dan menarik. Untuk gerak sebaliknya diperlukan otot pasangannya.' },
  { tanya: 'Berapa kira-kira berat otak orang dewasa?', pilihan: ['Sekitar 400 gram', 'Sekitar 3 kg', 'Sekitar 1,4 kg', 'Sekitar 800 gram'], benar: 2,
    alasan: 'Otak dewasa beratnya sekitar 1,3 sampai 1,4 kg dan berisi sekitar 86 miliar sel saraf.' },
  { tanya: 'Saat tangan menyentuh benda panas, siapa yang pertama memerintahkan tangan menarik diri?', pilihan: ['Sumsum tulang belakang, lewat gerak refleks', 'Otak besar, setelah berpikir sejenak', 'Jantung, lewat detak yang makin cepat', 'Mata, setelah melihat benda itu panas'], benar: 0,
    alasan: 'Gerak refleks diatur sumsum tulang belakang sehingga tangan sudah menarik diri sebelum otak menyadari rasa panas.' },
  { tanya: 'Organ mana yang bisa tumbuh kembali setelah sebagian diangkat?', pilihan: ['Jantung', 'Otak', 'Hati', 'Mata'], benar: 2,
    alasan: 'Hati punya kemampuan tumbuh kembali yang luar biasa, sisanya bisa kembali mendekati ukuran semula.' },
  { tanya: 'Berapa ruas tulang leher manusia?', pilihan: ['5', '7', '12', '33'], benar: 1,
    alasan: 'Manusia punya 7 ruas tulang leher, sama dengan jerapah.' },
  { tanya: 'Di mana sel telur biasanya dibuahi?', pilihan: ['Di ovarium', 'Di tuba falopi', 'Di vagina', 'Di kandung kemih'], benar: 1,
    alasan: 'Pembuahan umumnya terjadi di bagian tuba falopi yang melebar. Calon janin lalu bergerak beberapa hari sampai tiba di rahim.' },
  { tanya: 'Kenapa testis berada di dalam skrotum, di luar rongga perut?', pilihan: ['Supaya mudah tumbuh besar', 'Karena pembentukan sperma butuh suhu sedikit lebih rendah', 'Supaya dekat dengan kandung kemih', 'Karena tidak muat di dalam perut'], benar: 1,
    alasan: 'Pembentukan sperma berjalan paling baik pada suhu sekitar 2 sampai 3 °C lebih rendah dari suhu inti tubuh.' },
  { tanya: 'Apa tugas kelenjar getah bening?', pilihan: ['Membuat empedu', 'Memompa limfa', 'Menyaring kuman dan menjadi markas sel kekebalan', 'Menyimpan lemak'], benar: 2,
    alasan: 'Kelenjar getah bening menyaring cairan limfa. Saat ada infeksi, sel kekebalan di dalamnya bertambah sehingga kelenjar membengkak.' },
  { tanya: 'Bagian otak mana yang mengatur keseimbangan dan koordinasi gerak?', pilihan: ['Lobus frontal', 'Otak kecil', 'Lobus oksipital', 'Hipofisis'], benar: 1,
    alasan: 'Otak kecil atau serebelum membandingkan perintah gerak dengan laporan dari otot dan telinga dalam, lalu mengirim koreksi.' },
  { tanya: 'Ruang jantung mana yang dindingnya paling tebal?', pilihan: ['Serambi kanan', 'Serambi kiri', 'Bilik kanan', 'Bilik kiri'], benar: 3,
    alasan: 'Bilik kiri memompa darah ke seluruh tubuh dengan tekanan sekitar 120 mmHg, jadi dindingnya paling tebal, sekitar 8 sampai 12 mm.' },
  { tanya: 'Apa yang menimbulkan bunyi lub-dub jantung?', pilihan: ['Darah di aorta', 'Katup jantung yang menutup', 'Paru-paru yang mengembang', 'Otot dada'], benar: 1,
    alasan: 'Lub adalah bunyi katup antara serambi dan bilik yang menutup, dub adalah bunyi katup aorta dan pulmonal yang menutup.' },
  { tanya: 'Saraf apa yang terbesar dan terpanjang di tubuh?', pilihan: ['Saraf optik', 'Saraf vagus', 'Saraf ulnaris', 'Saraf skiatik'], benar: 3,
    alasan: 'Saraf skiatik berjalan dari punggung bawah sampai ke kaki dan di pangkalnya kira-kira selebar ibu jari.' },
  { tanya: 'Otot apa yang terbesar di tubuh?', pilihan: ['Otot bokong (gluteus maksimus)', 'Otot paha depan', 'Otot dada', 'Otot betis'], benar: 0,
    alasan: 'Gluteus maksimus adalah otot terbesar menurut volumenya. Otot ini menegakkan badan saat berdiri, naik tangga, dan berlari.' },
  { tanya: 'Arteri mana yang membawa darah miskin oksigen?', pilihan: ['Aorta', 'Arteri karotis', 'Arteri pulmonalis', 'Arteri femoralis'], benar: 2,
    alasan: 'Arteri pulmonalis membawa darah dari bilik kanan ke paru-paru untuk mengambil oksigen. Namanya tetap arteri karena alirannya menjauhi jantung.' },
  { tanya: 'Berapa rasa dasar yang bisa dikecap lidah?', pilihan: ['3', '5', '8', '12'], benar: 1,
    alasan: 'Lima rasa dasar: manis, asin, asam, pahit, dan umami. Semuanya bisa dirasakan di seluruh bagian lidah.' },
  { tanya: 'Rata-rata, apa beda panggul perempuan dibanding laki-laki?', pilihan: ['Lebih sempit dan tinggi', 'Sama persis', 'Lebih lebar dengan rongga lebih bulat', 'Tidak punya tulang kemaluan'], benar: 2,
    alasan: 'Panggul perempuan rata-rata lebih lebar dan rongganya lebih bulat sehingga menyediakan jalan lahir.' },
  { tanya: 'Kelenjar mana yang dijuluki kelenjar induk?', pilihan: ['Hipofisis', 'Tiroid', 'Adrenal', 'Pankreas'], benar: 0,
    alasan: 'Hipofisis di dasar otak melepas hormon yang memerintah kelenjar tiroid, adrenal, dan kelenjar kelamin.' },
  { tanya: 'Di mana sumsum tulang belakang berakhir pada orang dewasa?', pilihan: ['Di tulang ekor', 'Di ruas leher ketujuh', 'Sekitar ruas pinggang 1 sampai 2', 'Di tengah ruas dada'], benar: 2,
    alasan: 'Sumsum berakhir sekitar ruas pinggang 1 sampai 2. Di bawahnya hanya ada berkas akar saraf yang disebut cauda equina.' },
].map((q) => ({ ...q, tanya: keepUnits(q.tanya), pilihan: q.pilihan.map(keepUnits), alasan: keepUnits(q.alasan) }))

export type Konsep = { id: string; judul: string; teks: string; contoh: string; organ?: string }

export const KONSEP: Konsep[] = [
  { id: 'sel', judul: 'Sel', organ: 'otak',
    teks: 'Satuan hidup terkecil. Tubuh orang dewasa tersusun dari sekitar 30 sampai 37 triliun sel dengan ratusan jenis berbeda.',
    contoh: 'Sel saraf di otak, sel otot, sel darah merah.' },
  { id: 'jaringan', judul: 'Jaringan', organ: 'bisep',
    teks: 'Kumpulan sel sejenis yang bekerja bersama untuk satu tugas. Ada empat jenis utama: jaringan otot, saraf, epitel, dan ikat.',
    contoh: 'Jaringan otot di bisep, jaringan saraf di sumsum tulang belakang.' },
  { id: 'organ', judul: 'Organ', organ: 'jantung',
    teks: 'Gabungan beberapa jaringan yang membentuk satu bagian dengan tugas khusus.',
    contoh: 'Jantung tersusun dari jaringan otot, saraf, dan ikat.' },
  { id: 'sistem', judul: 'Sistem organ', organ: 'lambung',
    teks: 'Beberapa organ yang bekerja sama untuk satu fungsi besar. Tubuh punya sekitar 11 sistem organ.',
    contoh: 'Lambung, usus, hati, dan pankreas membentuk sistem pencernaan.' },
  { id: 'homeostasis', judul: 'Homeostasis', organ: 'kulit',
    teks: 'Kemampuan tubuh menjaga keadaan di dalam tetap stabil walau keadaan di luar berubah.',
    contoh: 'Saat kepanasan kita berkeringat supaya suhu tubuh tetap sekitar 37 °C.' },
].map((k) => ({ ...k, teks: keepUnits(k.teks), contoh: keepUnits(k.contoh) }))

export type Istilah = { kata: string; arti: string }

export const GLOSARIUM: Istilah[] = [
  { kata: 'Alveoli', arti: 'Kantong udara mungil di ujung saluran paru-paru, tempat oksigen masuk ke darah.' },
  { kata: 'Aorta', arti: 'Arteri terbesar yang membawa darah kaya oksigen keluar dari jantung.' },
  { kata: 'Arteri', arti: 'Pembuluh darah yang membawa darah menjauhi jantung.' },
  { kata: 'Vena', arti: 'Pembuluh darah yang membawa darah kembali ke jantung.' },
  { kata: 'Kapiler', arti: 'Pembuluh darah paling halus, tempat zat berpindah antara darah dan sel.' },
  { kata: 'Bronkus', arti: 'Cabang saluran napas dari tenggorokan menuju paru-paru.' },
  { kata: 'Empedu', arti: 'Cairan dari hati yang membantu mencerna lemak.' },
  { kata: 'Enzim', arti: 'Zat yang mempercepat reaksi kimia, misalnya memecah makanan.' },
  { kata: 'Hormon', arti: 'Pesan kimia yang dikirim kelenjar lewat darah ke organ lain.' },
  { kata: 'Insulin', arti: 'Hormon dari pankreas yang membantu sel menyerap gula dari darah.' },
  { kata: 'Kimus', arti: 'Bubur makanan yang keluar dari lambung menuju usus halus.' },
  { kata: 'Metabolisme', arti: 'Semua proses kimia di tubuh untuk membuat dan memakai energi.' },
  { kata: 'Nefron', arti: 'Unit penyaring mikroskopis di dalam ginjal.' },
  { kata: 'Neuron', arti: 'Sel saraf yang menghantarkan sinyal listrik.' },
  { kata: 'Refleks', arti: 'Gerak otomatis yang sangat cepat tanpa menunggu perintah otak besar.' },
  { kata: 'Sumsum tulang belakang', arti: 'Berkas saraf di dalam tulang belakang yang menghubungkan otak dengan tubuh.' },
  { kata: 'Sumsum tulang', arti: 'Jaringan lunak di dalam tulang yang membuat sel darah.' },
  { kata: 'Tendon', arti: 'Jaringan ikat kuat yang menyambung otot ke tulang.' },
  { kata: 'Tulang rawan', arti: 'Jaringan lentur dan licin, misalnya di ujung sendi dan daun telinga.' },
  { kata: 'Ureter', arti: 'Saluran yang mengalirkan urine dari ginjal ke kandung kemih.' },
  { kata: 'Vili', arti: 'Tonjolan halus seperti jari di dinding usus halus yang memperluas permukaan penyerapan.' },
  { kata: 'Peristaltik', arti: 'Gerak meremas bergelombang yang mendorong makanan di saluran cerna.' },
  { kata: 'Serambi', arti: 'Ruang jantung bagian atas yang menerima darah. Disebut juga atrium.' },
  { kata: 'Bilik', arti: 'Ruang jantung bagian bawah yang memompa darah keluar. Disebut juga ventrikel.' },
  { kata: 'Homeostasis', arti: 'Kemampuan tubuh menjaga keadaan di dalam tetap stabil.' },
  { kata: 'Sinaps', arti: 'Titik sambung antara dua sel saraf, tempat sinyal diteruskan.' },
  { kata: 'Testis', arti: 'Kelenjar kelamin laki-laki di dalam skrotum yang membuat sperma dan hormon testosteron.' },
  { kata: 'Ovarium', arti: 'Kelenjar kelamin perempuan yang menyimpan sel telur dan membuat hormon estrogen dan progesteron.' },
  { kata: 'Ovulasi', arti: 'Lepasnya satu sel telur yang sudah matang dari ovarium, biasanya sekitar pertengahan siklus haid.' },
  { kata: 'Tuba falopi', arti: 'Saluran yang menangkap sel telur dari ovarium dan menjadi tempat pembuahan biasanya terjadi.' },
  { kata: 'Uterus', arti: 'Rahim, tempat janin tumbuh selama kehamilan.' },
  { kata: 'Prostat', arti: 'Kelenjar sebesar buah kenari di bawah kandung kemih laki-laki yang membuat sebagian cairan air mani.' },
  { kata: 'Epididimis', arti: 'Saluran berkelok di belakang testis tempat sperma dimatangkan dan disimpan.' },
  { kata: 'Limfa', arti: 'Cairan bening dari jaringan tubuh yang mengalir di pembuluh limfa, disaring kelenjar getah bening, lalu kembali ke darah.' },
  { kata: 'Kelenjar getah bening', arti: 'Penyaring kecil berbentuk kacang di sepanjang pembuluh limfa, tempat sel kekebalan berjaga.' },
  { kata: 'Timus', arti: 'Kelenjar di belakang tulang dada tempat sel T dilatih mengenali kuman.' },
  { kata: 'Sel T', arti: 'Jenis sel darah putih yang dilatih di timus untuk mengenali dan melawan sel yang terinfeksi.' },
  { kata: 'Katup jantung', arti: 'Pintu satu arah di dalam jantung yang menjaga darah selalu mengalir maju.' },
  { kata: 'Lobus', arti: 'Bagian besar sebuah organ yang dibatasi lekukan, misalnya lobus otak atau lobus paru.' },
  { kata: 'Serebelum', arti: 'Otak kecil di belakang bawah kepala yang mengatur keseimbangan dan koordinasi.' },
  { kata: 'Batang otak', arti: 'Penghubung otak dan sumsum tulang belakang yang mengatur napas dan detak jantung secara otomatis.' },
  { kata: 'Hipotalamus', arti: 'Bagian otak di atas hipofisis yang mengatur suhu tubuh, lapar, haus, dan memerintah hipofisis.' },
  { kata: 'Hipofisis', arti: 'Kelenjar sebesar kacang di dasar otak yang mengatur banyak kelenjar lain, dijuluki kelenjar induk.' },
  { kata: 'Paratiroid', arti: 'Empat kelenjar kecil di belakang tiroid yang menjaga kadar kalsium darah.' },
  { kata: 'Adrenalin', arti: 'Hormon dari kelenjar adrenal yang mempercepat detak jantung saat kita terkejut atau takut.' },
  { kata: 'Kortisol', arti: 'Hormon dari kelenjar adrenal yang membantu tubuh menghadapi stres dan mengatur gula darah.' },
  { kata: 'Mielin', arti: 'Selubung lemak di sekitar akson yang membuat sinyal saraf melaju lebih cepat.' },
  { kata: 'Akson', arti: 'Serabut panjang sel saraf yang mengirim sinyal ke sel berikutnya.' },
  { kata: 'Trombosit', arti: 'Keping darah yang membantu darah membeku saat ada luka.' },
  { kata: 'Trakea', arti: 'Batang tenggorok, saluran udara berlapis cincin tulang rawan dari leher ke dada.' },
  { kata: 'Pleksus', arti: 'Anyaman saraf tempat beberapa akar saraf bergabung lalu bercabang lagi.' },
  { kata: 'Cauda equina', arti: 'Berkas akar saraf di bawah ujung sumsum tulang belakang yang bentuknya mirip ekor kuda.' },
  { kata: 'Vena porta', arti: 'Vena yang membawa darah dari usus dan limpa ke hati untuk diolah dulu.' },
  { kata: 'Koklea', arti: 'Rumah siput, bagian telinga dalam berbentuk spiral yang mengubah getaran suara menjadi sinyal saraf.' },
  { kata: 'Kuncup pengecap', arti: 'Kelompok sel di lidah yang merasakan manis, asin, asam, pahit, dan umami.' },
  { kata: 'Umami', arti: 'Rasa gurih, salah satu dari lima rasa dasar, misalnya pada kaldu.' },
  { kata: 'Sesamoid', arti: 'Tulang kecil yang tumbuh di dalam tendon, contohnya tempurung lutut.' },
  { kata: 'Sendi', arti: 'Tempat dua tulang bertemu dan bergerak satu sama lain.' },
  { kata: 'Glomerulus', arti: 'Gumpalan pembuluh kapiler di nefron tempat darah disaring.' },
  { kata: 'Fimbria', arti: 'Jumbai di ujung tuba falopi yang menyapu sel telur dari permukaan ovarium.' },
].sort((a, b) => a.kata.localeCompare(b.kata, 'id')).map((g) => ({ ...g, arti: keepUnits(g.arti) }))

/** Perbandingan ukuran nyata dengan benda sehari-hari. Hitungannya ditulis supaya bisa dicek ulang. */
export const PERBANDINGAN: { organ: string; judul: string; teks: string }[] = [
  { organ: 'usus-halus', judul: 'Panjang usus halus', teks: 'Sekitar 6 meter, kira-kira sepanjang 3 orang dewasa setinggi 175 cm yang berbaring berjajar (3 × 1,75 m = 5,25 m) ditambah setengah orang lagi.' },
  { organ: 'paru', judul: 'Luas permukaan alveoli', teks: 'Sekitar 50 sampai 75 m², hampir seluas lapangan bulu tangkis ganda yang luasnya sekitar 82 m² (13,4 m × 6,1 m).' },
  { organ: 'jantung', judul: 'Detak seumur hidup', teks: 'Pada 70 detak per menit, jantung berdetak sekitar 2,8 miliar kali dalam 75 tahun (70 × 60 × 24 × 365 × 75).' },
  { organ: 'jantung', judul: 'Darah yang dipompa sehari', teks: 'Sekitar 5 liter per menit saat istirahat, atau sekitar 7.200 liter sehari (5 × 60 × 24). Jumlah itu setara 36 drum berisi 200 liter.' },
  { organ: 'ginjal', judul: 'Cairan yang disaring ginjal', teks: 'Sekitar 180 liter sehari, setara hampir 9,5 galon air isi ulang 19 liter (180 ÷ 19).' },
  { organ: 'kulit', judul: 'Luas kulit', teks: 'Sekitar 1,5 sampai 2 m², kira-kira seluas daun pintu berukuran 90 cm × 200 cm (1,8 m²).' },
  { organ: 'sumsum-tulang-belakang', judul: 'Kecepatan sinyal saraf', teks: 'Serabut saraf tercepat menghantar sinyal sekitar 120 meter per detik, atau sekitar 430 km per jam (120 × 3,6). Itu lebih cepat dari kereta cepat yang melaju sekitar 350 km per jam.' },
  { organ: 'paru', judul: 'Napas dalam sehari', teks: 'Pada 15 napas per menit, kita bernapas sekitar 21.600 kali sehari (15 × 60 × 24).' },
]
