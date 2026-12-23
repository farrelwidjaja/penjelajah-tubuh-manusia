// Uji data dan logika tanpa browser: node --experimental-strip-types tests/data.test.ts
import { ORGANS, ORGAN_MAP } from '../src/data/organs.ts'
import { SYSTEMS, TOUR, QUIZ, KONSEP, GLOSARIUM } from '../src/data/learn.ts'
import { searchOrgans } from '../src/lib/search.ts'
import { unitChunks } from '../src/lib/text.ts'

let pass = 0
let fail = 0
function ok(cond: unknown, name: string) {
  if (cond) pass++
  else { fail++; console.error('GAGAL:', name) }
}

const WAJIB = ['otak', 'mata', 'jantung', 'paru', 'hati', 'lambung', 'usus-halus', 'usus-besar', 'ginjal', 'kandung-kemih', 'tengkorak', 'rusuk', 'tulang-belakang', 'femur', 'bisep', 'kulit']
const TAMBAHAN = ['pankreas', 'limpa', 'tiroid', 'diafragma']
for (const id of [...WAJIB, ...TAMBAHAN]) ok(ORGAN_MAP[id], `organ ${id} ada`)
ok(ORGANS.filter((o) => !o.sex).length >= 20, 'organ bersama minimal 20')
const REPRO_L = ['testis', 'epididimis', 'vas-deferens', 'prostat', 'penis', 'skrotum']
const REPRO_P = ['ovarium', 'tuba-falopi', 'uterus', 'vagina', 'kelenjar-susu']
for (const id of REPRO_L) ok(ORGAN_MAP[id]?.sex === 'l', `organ laki-laki ${id}`)
for (const id of REPRO_P) ok(ORGAN_MAP[id]?.sex === 'p', `organ perempuan ${id}`)
for (const o of ORGANS.filter((o) => o.sex)) ok(o.bagian && o.bagian.length >= 3 && o.jaga && o.jaga.length > 20, `panel ${o.id} lengkap dengan bagian dan cara menjaga`)
for (const o of ORGANS) {
  ok(o.fungsi.length > 20 && o.analogi.length > 20 && o.masalah.length > 20 && o.unik.length > 20, `teks ${o.id} lengkap`)
  ok(o.cara.length >= 3, `cara kerja ${o.id} minimal 3 langkah`)
  ok(o.angka.length >= 3, `angka ${o.id} minimal 3`)
  ok(o.analogi.toLowerCase().startsWith('seperti'), `analogi ${o.id} diawali "Seperti"`)
}

// angka acuan dari spesifikasi
const all = (id: string) => ORGAN_MAP[id].angka.map((a) => a.nilai).join(' ')
ok(/300 gram/.test(all('jantung')) && /100\.000 kali sehari/.test(all('jantung')), 'jantung 300 gram, 100.000 kali sehari')
ok(/1,4 kg/.test(all('otak')), 'otak sekitar 1,4 kg')
ok(/300 juta/.test(all('paru')), 'paru 300 juta alveoli')
ok(/6 meter/.test(all('usus-halus')), 'usus halus 6 meter')
ok(/206/.test(all('femur')), '206 tulang')
ok(/2 m²/.test(all('kulit')), 'kulit sekitar 2 m²')

// teks: angka dan satuan tidak terpisah, tidak ada spasi ganda atau spasi sebelum tanda baca
const texts: string[] = []
for (const o of ORGANS) texts.push(o.nama, o.fungsi, o.analogi, ...o.cara, ...(o.bagian ?? []), ...o.angka.flatMap((a) => [a.label, a.nilai]), o.masalah, o.unik, ...(o.jaga ? [o.jaga] : []))
for (const s of SYSTEMS) texts.push(s.nama, s.ringkas)
for (const t of TOUR) texts.push(t.judul, t.teks)
for (const q of QUIZ) texts.push(q.tanya, ...q.pilihan, q.alasan)
for (const k of KONSEP) texts.push(k.judul, k.teks, k.contoh)
for (const g of GLOSARIUM) texts.push(g.kata, g.arti)
let bad = 0
for (const t of texts) {
  // teks tersimpan memakai spasi biasa, bukan spasi tak terputus
  if (/\u00a0/.test(t)) { bad++; console.error('spasi tak terputus:', t) }
  // setiap angka yang diikuti satuan dibungkus utuh sehingga tidak patah baris
  for (const m of t.matchAll(/\d[\d.,]*\s+(?:%|°|m²|mm|cm|kg|gram|liter|ml|meter|°C|jam|menit|detik|hari|juta|miliar|triliun|kali)(?![a-z])/g)) {
    if (!unitChunks(t).some((c) => c.nw && c.t.includes(m[0]))) { bad++; console.error('angka-satuan bisa terpisah:', m[0], 'dalam', t) }
  }
  if (/ {2}|\s[,.;:!?]|[,;:][^\s\d)]|\.[A-Za-z]/.test(t.replace(/\d[.,]\d/g, '0'))) { bad++; console.error('spasi atau tanda baca:', t) }
}
// rentang angka juga utuh
ok(unitChunks('sekitar 12 sampai 20 kali per menit').some((c) => c.nw && c.t === '12 sampai 20 kali'), 'rentang dengan satuan utuh')
ok(unitChunks('pH sekitar 1,5 sampai 3,5').some((c) => c.nw && c.t === '1,5 sampai 3,5'), 'rentang pH utuh')
ok(unitChunks('otak 1,4 kg').map((c) => c.t).join('') === 'otak 1,4 kg', 'teks tidak berubah saat dipecah')
// gaya huruf: nama organ memakai huruf besar hanya di awal
for (const o of ORGANS) ok(!/\s[A-Z]/.test(o.nama), `nama ${o.nama} memakai huruf kecil setelah kata pertama`)
ok(bad === 0, 'teks rapi')

// sistem, tur, kuis, konsep, glosarium
ok(SYSTEMS.length >= 9, 'minimal 9 sistem')
ok(SYSTEMS.some((s) => s.id === 'reproduksi'), 'sistem reproduksi ada')
for (const s of SYSTEMS) for (const id of s.organ) ok(ORGAN_MAP[id], `sistem ${s.id} merujuk organ ${id}`)
ok(TOUR.length >= 8, 'tur minimal 8 pemberhentian')
ok(['kulit', 'bisep', 'femur', 'jantung', 'paru', 'otak', 'usus-halus', 'ginjal'].every((id) => TOUR.some((t) => t.organ === id)), 'tur mencakup 8 topik wajib')
ok(QUIZ.length >= 10, 'kuis minimal 10 soal')
for (const q of QUIZ) ok(q.benar >= 0 && q.benar < q.pilihan.length && new Set(q.pilihan).size === q.pilihan.length && q.alasan.length > 20, `soal "${q.tanya}" valid`)
const pos = QUIZ.map((q) => q.benar)
ok(new Set(pos).size >= 3, 'posisi jawaban benar tersebar')
ok(KONSEP.map((k) => k.id).join() === 'sel,jaringan,organ,sistem,homeostasis', '5 kartu konsep')
ok(GLOSARIUM.length >= 20, 'glosarium minimal 20 istilah')
for (const g of GLOSARIUM) ok(/[.!?]$/.test(g.arti.trim()), `definisi ${g.kata} di glosarium berakhir tanda baca`)

// pencarian toleran salah ketik
const first = (q: string) => searchOrgans(q)[0]?.id
ok(first('jntung') === 'jantung', 'jntung -> jantung')
ok(first('paru') === 'paru', 'paru -> paru-paru')
ok(first('ginjl') === 'ginjal', 'ginjl -> ginjal')
ok(first('otka') === 'otak', 'otka -> otak')
ok(first('lambng') === 'lambung', 'lambng -> lambung')
ok(first('usus besr') === 'usus-besar', 'usus besr -> usus besar')
ok(first('tulang belakng') === 'tulang-belakang', 'tulang belakng')
ok(first('femur') === 'femur', 'femur')
ok(first('bisep') === 'bisep', 'bisep')
ok(first('Kandung kemih') === 'kandung-kemih', 'kandung kemih')
ok(first('tengkorak') === 'tengkorak', 'tengkorak')
ok(first('pankreas') === 'pankreas', 'pankreas')
for (const w of ['kulkas', 'xyzzy', 'mobil', 'qwerty', 'asdf', 'pesawat']) ok(searchOrgans(w).length === 0, `"${w}" tidak menemukan apa-apa`)

// sumber teks tidak boleh memuat spasi tak terputus atau penyambung kata: pembaca layar tertentu membuangnya dan kata menyatu
{
  const fs = await import('node:fs')
  const files = ['src/ui/Panels.tsx', 'src/ui/Chrome.tsx', 'src/ui/Learn.tsx', 'src/ui/Inset.tsx', 'src/data/learn.ts', 'src/data/organs.ts', 'src/data/organsBagian.ts', 'src/data/organsRangkaOtot.ts']
  for (const f of files) { const t = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'); ok(!/[\u00a0\u2060\u202f]|\\u00a0|\\u2060/.test(t), `${f} tanpa spasi tak terputus`) }
}
console.log(`${pass} lulus, ${fail} gagal`)
if (fail) process.exit(1)
