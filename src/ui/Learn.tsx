import { Satu } from './Satu.tsx'
import { useMemo, useState } from 'react'
import { ORGANS, ORGAN_MAP } from '../data/organs.ts'
import { KONSEP, GLOSARIUM, QUIZ, SYSTEMS, PERBANDINGAN, type Soal } from '../data/learn.ts'
import { LAYERS, SEX_NAMA } from '../data/types.ts'
import { useStore, type Quality } from '../state/store.ts'
import { focusOrgan, startTour, openSystem, inModel } from '../state/actions.ts'
import { matchScore } from '../lib/search.ts'
import { save, setWelcomeSeen } from '../lib/persist.ts'
import { setSound } from '../lib/sound.ts'
import { SheetHeader } from './Panels.tsx'
import { Teks } from './Teks.tsx'
import { IMap, IQuiz, IBook, IList, ISettings, ILayers } from './icons.tsx'

const close = () => useStore.getState().setSheet(null)

export function OrganList() {
  const sex = useStore((s) => s.sex)
  const here = ORGANS.filter((o) => !o.sex || o.sex === sex)
  const other = ORGANS.filter((o) => o.sex && o.sex !== sex)
  const groups = [
    { nama: 'Kulit dan otot', ids: here.filter((o) => o.layer === 'kulit' || o.layer === 'otot') },
    { nama: 'Tulang', ids: here.filter((o) => o.layer === 'tulang') },
    { nama: 'Organ dalam', ids: here.filter((o) => o.layer === 'organ' && !o.systems.includes('reproduksi') && !o.induk) },
    { nama: 'Bagian jantung, otak, dan saluran napas', ids: here.filter((o) => o.layer === 'organ' && !!o.induk) },
    { nama: 'Pembuluh darah', ids: here.filter((o) => o.layer === 'pembuluh') },
    { nama: 'Saraf', ids: here.filter((o) => o.layer === 'saraf') },
    { nama: `Organ reproduksi ${SEX_NAMA[sex]}`, ids: here.filter((o) => o.systems.includes('reproduksi')) },
    { nama: `Ada di model ${SEX_NAMA[sex === 'l' ? 'p' : 'l']}`, ids: other },
  ].filter((g) => g.ids.length)
  return (
    <div className="sheet-body" aria-labelledby="judul-daftar">
      <SheetHeader id="judul-daftar" kicker={`${here.length} bagian tubuh di model ${SEX_NAMA[sex]}`} title="Daftar organ" onClose={close} />
      <p className="lead">Pilih salah satu untuk langsung melihatnya di model dan membaca penjelasannya.</p>
      {groups.map((g) => (
        <section key={g.nama}>
          <h3>{g.nama}</h3>
          <ul className="organ-list">
            {g.ids.sort((a, b) => a.nama.localeCompare(b.nama, 'id')).map((o) => (
              <li key={o.id}>
                <button className="list-btn" onClick={() => focusOrgan(o.id)}>
                  <span className="sw" style={{ background: LAYERS.find((l) => l.id === o.layer)!.warna }} />
                  <Satu teks={`${o.nama}, ${o.fungsi.split(/[,:.]/)[0]}`}>
                    <span className="list-name">{o.nama}</span>{' '}
                    <span className="list-sub">{o.fungsi.split(/[,:.]/)[0]}</span>
                  </Satu>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h3>Sistem tubuh</h3>
        <div className="chips">
          {SYSTEMS.map((s) => <button key={s.id} className="chip" onClick={() => openSystem(s.id)}>{s.nama}</button>)}
        </div>
      </section>
    </div>
  )
}

export function LearnSheet() {
  const [tab, setTab] = useState<'jalur' | 'kartu' | 'konsep' | 'banding' | 'glosarium'>('jalur')
  const [q, setQ] = useState('')
  const terms = useMemo(() => {
    if (!q.trim()) return GLOSARIUM
    const scored = GLOSARIUM.map((g) => ({ g, s: matchScore(q, [g.kata]) ?? (g.arti.toLowerCase().includes(q.trim().toLowerCase()) ? 3 : null) }))
    return scored.filter((x) => x.s !== null).sort((a, b) => (a.s as number) - (b.s as number)).map((x) => x.g)
  }, [q])
  return (
    <div className="sheet-body" aria-labelledby="judul-belajar">
      <SheetHeader id="judul-belajar" kicker="Belajar" title="Konsep dan istilah" onClose={close} />
      <div className="seg" role="tablist" aria-label="Bagian belajar">
        {([['jalur', 'Jalur belajar'], ['kartu', 'Kartu ingatan'], ['konsep', 'Konsep dasar'], ['banding', 'Perbandingan ukuran'], ['glosarium', 'Glosarium']] as const).map(([id, nama]) => (
          <button key={id} role="tab" className="seg-btn" aria-selected={tab === id} aria-pressed={tab === id} onClick={() => setTab(id)}>{nama}</button>
        ))}
      </div>
      {tab === 'jalur' ? <LearningPath /> : tab === 'kartu' ? <Flashcards /> : tab === 'banding' ? (
        <div className="concepts">
          <p className="small">Ukuran tubuh yang sulit dibayangkan, dibandingkan dengan benda sehari-hari. Hitungannya ditulis supaya bisa dicek sendiri.</p>
          {PERBANDINGAN.map((p) => (
            <article key={p.judul} className="card compare">
              <h3>{p.judul}</h3>
              <p><Teks s={p.teks} /></p>
              <button className="btn" onClick={() => focusOrgan(p.organ)}>{`Lihat ${ORGAN_MAP[p.organ].nama.toLowerCase()}`}</button>
            </article>
          ))}
        </div>
      ) : tab === 'konsep' ? (
        <div className="concepts">
          <p className="small">Dari yang terkecil sampai yang terbesar: sel membentuk jaringan, jaringan membentuk organ, organ membentuk sistem organ.</p>
          {KONSEP.map((k, i) => (
            <article key={k.id} className="card concept">
              <p className="kicker">{`${i + 1} dari ${KONSEP.length}`}</p>
              <h3>{k.judul}</h3>
              <p><Teks s={k.teks} /></p>
              <p className="small"><Satu teks={`Contoh: ${k.contoh}`}><span className="tb">Contoh: </span>{k.contoh}</Satu></p>
              {k.organ && <button className="btn" onClick={() => focusOrgan(k.organ!)}>Lihat di tubuh</button>}
            </article>
          ))}
        </div>
      ) : (
        <div>
          <label className="field">
            <span>Cari istilah</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Misalnya alveoli" autoComplete="off" />
          </label>
          {terms.length ? (
            <dl className="glossary">
              {terms.map((g) => <div key={g.kata} className="term"><dt>{g.kata}</dt><dd><Teks s={g.arti} /></dd></div>)}
            </dl>
          ) : (
            <div className="empty">
              <p><strong>Belum ada istilah “{q.trim()}”.</strong></p>
              <p className="small">Coba kata lain, misalnya enzim, refleks, atau vili.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function shuffle<T>(a: T[]): T[] {
  const b = a.slice()
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

export function QuizSheet() {
  const best = useStore((s) => s.quizBest)
  const [round, setRound] = useState(0)
  // setiap putaran berisi 12 soal yang diambil acak dari bank soal
  const qs = useMemo<Soal[]>(() => shuffle(QUIZ).slice(0, 12), [round])
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const done = i >= qs.length
  const q = qs[Math.min(i, qs.length - 1)]
  const answer = (k: number) => {
    if (pick !== null) return
    setPick(k)
    if (k === q.benar) setScore((s) => s + 1)
  }
  const next = () => {
    const ni = i + 1
    setI(ni)
    setPick(null)
    if (ni >= qs.length) {
      const final = score
      if (best === null || final > best) { useStore.setState({ quizBest: final }); save('kuis-terbaik', final) }
    }
  }
  const again = () => { setRound((r) => r + 1); setI(0); setPick(null); setScore(0) }
  return (
    <div className="sheet-body" aria-labelledby="judul-kuis">
      <SheetHeader id="judul-kuis" kicker={done ? 'Kuis selesai' : `Soal ${i + 1} dari ${qs.length}`} title="Kuis tubuh manusia" onClose={close} />
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={Math.min(i + (pick !== null ? 1 : 0), qs.length)} aria-label="Kemajuan kuis">
        <span style={{ width: `${(Math.min(i + (pick !== null ? 1 : 0), qs.length) / qs.length) * 100}%` }} />
      </div>
      {!done ? (
        <div className="quiz">
          <p className="question"><Teks s={q.tanya} /></p>
          <div className="options">
            {q.pilihan.map((p, k) => {
              const state = pick === null ? '' : k === q.benar ? 'is-right' : k === pick ? 'is-wrong' : 'is-dim'
              return (
                <button key={k} className={'option ' + state} onClick={() => answer(k)} disabled={pick !== null && k !== pick && k !== q.benar} aria-pressed={pick === k}>
                  <span className="opt-letter" aria-hidden="true">{'ABCD'[k]}</span>{' '}<span className="opt-text"><Teks s={p} /></span>
                </button>
              )
            })}
          </div>
          {pick !== null && (
            <div className={'feedback ' + (pick === q.benar ? 'ok' : 'no')} aria-live="polite">
              <p><strong>{pick === q.benar ? 'Benar! ' : 'Belum tepat. '}</strong><Teks s={q.alasan} /></p>
              <button className="btn primary" onClick={next} autoFocus>{i + 1 < qs.length ? 'Soal berikutnya' : 'Lihat skor'}</button>
            </div>
          )}
          <p className="small">{`Skor sementara: ${score} benar`}</p>
        </div>
      ) : (
        <div className="quiz-end">
          <p className="big-score nw"><Satu teks={`${score} dari ${qs.length}`}><span className="tb">{score}</span>{' '}<span>{`dari ${qs.length}`}</span></Satu></p>
          <p className="lead">{score === qs.length ? 'Sempurna! Kamu sudah mengenal tubuhmu dengan sangat baik.' : score >= qs.length * 0.7 ? 'Hebat! Tinggal sedikit lagi untuk nilai sempurna.' : score >= qs.length * 0.4 ? 'Lumayan. Coba jelajahi organnya lagi, lalu ulangi kuis.' : 'Tidak apa-apa, semua orang mulai dari sini. Ikuti tur dulu, lalu coba lagi.'}</p>
          {best !== null && <p className="small">{`Skor terbaikmu di perangkat ini: ${Math.max(best, score)} dari ${qs.length}`}</p>}
          <div className="row-btns">
            <button className="btn primary" onClick={again}>Main lagi</button>
            <button className="btn" onClick={() => { close(); startTour() }}>Ikuti tur</button>
          </div>
        </div>
      )}
    </div>
  )
}

const QUALITIES: { id: Quality; nama: string }[] = [
  { id: 'otomatis', nama: 'Otomatis' }, { id: 'rendah', nama: 'Rendah' }, { id: 'sedang', nama: 'Sedang' }, { id: 'tinggi', nama: 'Tinggi' },
]

export function SettingsSheet() {
  const s = useStore()
  const rmVal = s.reduceMotion === null ? 'sistem' : s.reduceMotion ? 'ya' : 'tidak'
  return (
    <div className="sheet-body" aria-labelledby="judul-atur">
      <SheetHeader id="judul-atur" kicker="Disimpan di perangkat ini saja" title="Pengaturan" onClose={close} />
      <section>
        <h3>Suara latar</h3>
        <label className="switch">
          <input type="checkbox" checked={s.sound} onChange={(e) => { s.setSettings({ sound: e.target.checked }); setSound(e.target.checked) }} />
          <span className="track" aria-hidden="true" />
          <span>{`Dengung lembut dan detak jantung ${s.sound ? '(menyala)' : '(mati)'}`}</span>
        </label>
      </section>
      <section>
        <h3>Kualitas grafis</h3>
        <div className="seg" role="group" aria-label="Kualitas grafis">
          {QUALITIES.map((q) => <button key={q.id} className="seg-btn" aria-pressed={s.quality === q.id} onClick={() => s.setSettings({ quality: q.id })}>{q.nama}</button>)}
        </div>
        <p className="small">{`Pilih Rendah bila model terasa patah-patah di ponselmu.${s.softMode ? ' Perangkat ini tidak bisa menampilkan 3D penuh, jadi model memakai mode gambar sederhana.' : ''}`}</p>
      </section>
      <section>
        <h3>Kurangi gerakan</h3>
        <div className="seg" role="group" aria-label="Kurangi gerakan">
          <button className="seg-btn" aria-pressed={rmVal === 'sistem'} onClick={() => s.setSettings({ reduceMotion: null })}>Ikuti perangkat</button>
          <button className="seg-btn" aria-pressed={rmVal === 'ya'} onClick={() => s.setSettings({ reduceMotion: true })}>Ya</button>
          <button className="seg-btn" aria-pressed={rmVal === 'tidak'} onClick={() => s.setSettings({ reduceMotion: false })}>Tidak</button>
        </div>
        <p className="small">Saat dikurangi, kamera berpindah tanpa terbang, putar otomatis berhenti, dan animasi hanya berjalan saat kamu memintanya.</p>
      </section>
      <section>
        <h3>Label nama organ</h3>
        <label className="switch">
          <input type="checkbox" checked={s.labels} onChange={(e) => s.setSettings({ labels: e.target.checked })} />
          <span className="track" aria-hidden="true" />
          <span>{s.labels ? 'Tampilkan label di model (menyala)' : 'Tampilkan label di model (mati)'}</span>
        </label>
      </section>
      <section>
        <h3>Putar otomatis</h3>
        <label className="switch">
          <input type="checkbox" checked={s.autoRotate} onChange={(e) => s.setSettings({ autoRotate: e.target.checked })} />
          <span className="track" aria-hidden="true" />
          <span>Model berputar pelan saat tidak disentuh</span>
        </label>
      </section>
      <section>
        <h3>Data</h3>
        <div className="row-btns">
          <button className="btn" onClick={() => { useStore.setState({ quizBest: null }); save('kuis-terbaik', null) }}>Hapus skor kuis</button>
          <button className="btn" onClick={() => { setWelcomeSeen(false); useStore.setState({ welcome: true, sheet: null }) }}>Tampilkan sambutan lagi</button>
        </div>
      </section>
    </div>
  )
}

export function MenuSheet() {
  const go = (sheet: 'list' | 'learn' | 'quiz' | 'settings' | 'layers') => useStore.getState().setSheet(sheet)
  return (
    <div className="sheet-body" aria-labelledby="judul-menu">
      <SheetHeader id="judul-menu" title="Menu" onClose={close} />
      <div className="menu-grid">
        <button className="menu-btn" onClick={() => { close(); startTour() }}><IMap /> <span>Tur terpandu</span></button>
        <button className="menu-btn" onClick={() => go('quiz')}><IQuiz /> <span>Kuis</span></button>
        <button className="menu-btn" onClick={() => go('list')}><IList /> <span>Daftar organ</span></button>
        <button className="menu-btn" onClick={() => go('learn')}><IBook /> <span>Konsep dan istilah</span></button>
        <button className="menu-btn" onClick={() => go('layers')}><ILayers /> <span>Lapisan tubuh</span></button>
        <button className="menu-btn" onClick={() => go('settings')}><ISettings /> <span>Pengaturan</span></button>
      </div>
    </div>
  )
}

/** Kalimat pertama sebuah teks, untuk ringkasan satu kalimat. */
const firstSentence = (t: string) => (t.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? t)

function SystemPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div className="chips" role="group" aria-label="Pilih sistem">
      {SYSTEMS.map((x) => <button key={x.id} className="chip" aria-pressed={value === x.id} onClick={() => onChange(x.id)}>{x.nama}</button>)}
    </div>
  )
}

/** Jalur belajar bertahap: urutan baca organ per sistem dengan ringkasan satu kalimat. */
function LearningPath() {
  const sex = useStore((s) => s.sex)
  const [sys, setSys] = useState('peredaran')
  const info = SYSTEMS.find((x) => x.id === sys)!
  const ids = info.organ.filter((id) => inModel(id, sex))
  return (
    <div className="concepts">
      <p className="small">Pilih sistem, lalu baca berurutan dari atas. Setiap langkah berisi satu kalimat inti; tekan namanya untuk melihat organnya di model dan membaca penjelasan lengkap.</p>
      <SystemPicker value={sys} onChange={setSys} />
      <article className="card">
        <h3>{`Sistem ${info.nama.toLowerCase()}`}</h3>
        <p className="small"><Teks s={firstSentence(info.ringkas)} /></p>
        <ol className="path-list">
          {ids.map((id) => (
            <li key={id}>
              <button className="link-btn" onClick={() => focusOrgan(id)}>{ORGAN_MAP[id].nama}</button>
              <span className="small"><Satu teks={`: ${firstSentence(ORGAN_MAP[id].fungsi)}`}>{' '}<Teks s={firstSentence(ORGAN_MAP[id].fungsi)} /></Satu></span>
            </li>
          ))}
        </ol>
        <div className="row-btns"><button className="btn" onClick={() => openSystem(info.id)}>Lihat sistem ini di model</button></div>
      </article>
    </div>
  )
}

/** Kartu ingatan: nama organ di depan, fungsi dan satu angka di belakang. */
function Flashcards() {
  const sex = useStore((s) => s.sex)
  const [sys, setSys] = useState('rangka')
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const [hafal, setHafal] = useState<string[]>([])
  const deck = SYSTEMS.find((x) => x.id === sys)!.organ.filter((id) => inModel(id, sex))
  const id = deck[i % deck.length]
  const o = ORGAN_MAP[id]
  const next = () => { setFlip(false); setI((v) => (v + 1) % deck.length) }
  return (
    <div className="flash">
      <p className="small">Tebak dulu fungsinya, lalu balik kartunya. Tandai kartu yang sudah kamu hafal.</p>
      <SystemPicker value={sys} onChange={(v) => { setSys(v); setI(0); setFlip(false); setHafal([]) }} />
      <p className="kicker" aria-live="polite">{`Kartu ${(i % deck.length) + 1} dari ${deck.length}, sudah hafal ${hafal.filter((h) => deck.includes(h)).length}`}</p>
      <button className="flash-card" onClick={() => setFlip((f) => !f)} aria-label={flip ? 'Kartu sisi belakang, tekan untuk membalik' : 'Kartu sisi depan, tekan untuk membalik'}>
        {flip ? (
          <span><Teks s={o.fungsi} /><br /><span className="small">{`${o.angka[0].label}: `}<Teks s={o.angka[0].nilai} /></span></span>
        ) : <strong>{o.nama}</strong>}
      </button>
      <div className="row-btns">
        <button className="btn" onClick={() => setFlip((f) => !f)}>{flip ? 'Lihat depan' : 'Balik kartu'}</button>
        <button className="btn" onClick={() => { setHafal((h) => (h.includes(id) ? h : [...h, id])); next() }}>Sudah hafal</button>
        <button className="btn primary" onClick={next}>Berikutnya</button>
      </div>
    </div>
  )
}
