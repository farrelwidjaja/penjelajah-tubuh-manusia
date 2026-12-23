import { Satu } from './Satu.tsx'
import { useEffect } from 'react'
import { ORGAN_MAP, CHILDREN } from '../data/organs.ts'
import { Insets } from './Inset.tsx'
import { SYSTEM_MAP, PERBANDINGAN } from '../data/learn.ts'
import { LAYERS, SEX_NAMA } from '../data/types.ts'
import { useStore, BPM, type Pace } from '../state/store.ts'
import { closeSystem, focusOrgan, inModel, setSex } from '../state/actions.ts'
import { PERBEDAAN } from '../data/organsReproduksi.ts'
import { useAnim } from './hooks.ts'
import { DIGEST_STAGES } from '../data/digest.ts'
import { IClose, IPlay, IPause, IReset, IFlame } from './icons.tsx'
import { Teks } from './Teks.tsx'

export function SheetHeader({ kicker, title, onClose, id }: { kicker?: string; title: string; onClose: () => void; id: string }) {
  return (
    <header className="sheet-head">
      <div className="sheet-titles">
        {kicker && <p className="kicker">{kicker}</p>}
        <h2 id={id}>{title}</h2>
      </div>
      <button className="icon-btn" onClick={onClose} aria-label="Tutup panel"><IClose /></button>
    </header>
  )
}

export function MedicalNote() {
  return <p className="note">Bahan belajar, bukan nasihat medis. Untuk keluhan kesehatan, tanyakan pada tenaga kesehatan.</p>
}

export function OrganPanel() {
  const id = useStore((s) => s.selected)
  if (!id) return null
  const o = ORGAN_MAP[id]
  const layer = LAYERS.find((l) => l.id === o.layer)!
  const systems = o.systems.map((sid) => SYSTEM_MAP[sid].nama)
  return (
    <div className="sheet-body" aria-labelledby="judul-organ">
      <SheetHeader id="judul-organ" kicker={['Lapisan ' + layer.nama.toLowerCase(), ...systems.map((n) => 'Sistem ' + n.toLowerCase())].join(' · ')} title={o.nama} onClose={() => useStore.getState().select(null)} />
      {o.induk && <p className="small">Bagian dari <button className="link-btn" onClick={() => focusOrgan(o.induk!)}>{ORGAN_MAP[o.induk].nama}</button></p>}
      <p className="lead"><Teks s={o.fungsi} /></p>
      <section className="card analogi">
        <h3>Seperti apa?</h3>
        <p><Teks s={o.analogi} /></p>
      </section>
      <section>
        <h3>Cara kerjanya</h3>
        <ol className="steps">{o.cara.map((c, i) => <li key={i}><Teks s={c} /></li>)}</ol>
      </section>
      {o.bagian && (
        <section>
          <h3>Bagian-bagiannya</h3>
          <ul className="parts">{o.bagian.map((b) => <li key={b}><Teks s={b} /></li>)}</ul>
          {CHILDREN[o.id] && (
            <>
              <p className="small">Klik bagian ini di model atau di sini:</p>
              <div className="chips">{CHILDREN[o.id].map((c) => <button key={c} className="chip" onClick={() => focusOrgan(c)}>{ORGAN_MAP[c].nama}</button>)}</div>
            </>
          )}
        </section>
      )}
      <section>
        <h3>Angka nyata</h3>
        <dl className="facts">
          {o.angka.map((a) => (
            <div key={a.label} className="fact"><dt>{a.label}</dt><dd><Teks s={a.nilai} /></dd></div>
          ))}
        </dl>
      </section>
      {PERBANDINGAN.filter((p) => p.organ === o.id).map((p) => (
        <section key={p.judul} className="card compare">
          <h3>{`Perbandingan: ${p.judul.toLowerCase()}`}</h3>
          <p><Teks s={p.teks} /></p>
        </section>
      ))}
      <Insets organ={o.id} />
      <section className="card caution">
        <h3>Gangguan umum dan tanda waspada</h3>
        <p><Teks s={o.masalah} /></p>
      </section>
      {o.jaga && (
        <section className="card care">
          <h3>Cara menjaga</h3>
          <p><Teks s={o.jaga} /></p>
        </section>
      )}
      <section className="card wow">
        <h3>Fakta menarik</h3>
        <p><Teks s={o.unik} /></p>
      </section>
      <MedicalNote />
      <div className="row-btns">
        <button className="btn" onClick={() => useStore.getState().cam({ kind: 'fly', organ: o.id })}>Lihat dari dekat lagi</button>
      </div>
    </div>
  )
}

export function SystemPanel() {
  const sys = useStore((s) => s.system)
  const sex = useStore((s) => s.sex)
  if (!sys) return null
  const info = SYSTEM_MAP[sys]
  const organs = info.organ.filter((id) => inModel(id, sex))
  return (
    <div className="sheet-body" aria-labelledby="judul-sistem">
      <SheetHeader id="judul-sistem" kicker="Sistem tubuh" title={'Sistem ' + info.nama.toLowerCase()} onClose={closeSystem} />
      <p className="lead"><Teks s={info.ringkas} /></p>
      {info.animasi === 'darah' && <BloodControls />}
      {info.animasi === 'napas' && <BreathControls />}
      {info.animasi === 'cerna' && <DigestControls />}
      {info.animasi === 'saraf' && <NerveControls />}
      {info.animasi === 'limfa' && <LymphControls />}
      {info.animasi === 'indra' && <SenseControls />}
      <section>
        <h3>Organ di sistem ini</h3>
        <div className="chips">
          {organs.map((id) => (
            <button key={id} className="chip" onClick={() => focusOrgan(id)}>{ORGAN_MAP[id].nama}</button>
          ))}
        </div>
        {sys === 'reproduksi' && <p className="small">{`Model ${SEX_NAMA[sex]} sedang tampil. `}<button className="link-btn" onClick={() => setSex(sex === 'l' ? 'p' : 'l')}>{`Lihat organ ${SEX_NAMA[sex === 'l' ? 'p' : 'l']}`}</button></p>}
      </section>
      {sys === 'reproduksi' && (
        <section>
          <h3>Perbedaan laki-laki dan perempuan</h3>
          <dl className="facts">
            {PERBEDAAN.map((p) => <div key={p.judul} className="fact"><dt>{p.judul}</dt><dd className="plain"><Teks s={p.teks} /></dd></div>)}
          </dl>
          <p className="small">Angka di atas adalah rata-rata. Setiap tubuh berbeda.</p>
        </section>
      )}
      <p className="hint">Bagian sistem ini disorot, bagian lain diredupkan.</p>
    </div>
  )
}

const PACES: { id: Pace; nama: string }[] = [
  { id: 'istirahat', nama: 'Istirahat' },
  { id: 'jalan', nama: 'Jalan' },
  { id: 'lari', nama: 'Lari' },
]

function BloodControls() {
  const pace = useStore((s) => s.pace)
  const bpm = useAnim((a) => Math.round(a.bpm), 150)
  return (
    <section className="card anim-card">
      <h3>Detak dan aliran darah</h3>
      <div className="seg" role="group" aria-label="Irama jantung">
        {PACES.map((p) => (
          <button key={p.id} className="seg-btn" aria-pressed={pace === p.id} onClick={() => useStore.setState({ pace: p.id })}>{p.nama}</button>
        ))}
      </div>
      <p className="readout nw" aria-live="polite"><Satu teks={`${bpm} detak per menit`}><span className="tb">{bpm}</span>{' '}<span>detak per menit</span></Satu></p>
      <p className="small">{`Target sekitar ${BPM[pace]} detak per menit. Saat bergerak, otot butuh lebih banyak oksigen, jadi jantung berdetak lebih cepat.`}</p>
      <ul className="legend">
        <li><span className="sw red" />Merah: darah kaya oksigen keluar dari jantung lewat arteri.</li>
        <li><span className="sw blue" />Biru: darah miskin oksigen kembali ke jantung lewat vena.</li>
      </ul>
      <p className="small">Darah sebenarnya tidak pernah biru. Warna biru hanya penanda yang lazim di gambar anatomi.</p>
    </section>
  )
}

function BreathControls() {
  const breath = useStore((s) => s.breath)
  const rate = useAnim((a) => a.breathRate, 200)
  const hold = useAnim((a) => a.holdLeft, 200)
  const step = useAnim((a) => a.breathStep, 200)
  const set = (b: 'normal' | 'dalam' | 'tahan') => useStore.setState({ breath: b, breathT0: performance.now() / 1000 })
  return (
    <section className="card anim-card">
      <h3>Napas</h3>
      <div className="seg" role="group" aria-label="Cara bernapas">
        <button className="seg-btn" aria-pressed={breath === 'normal'} onClick={() => set('normal')}>Biasa</button>
        <button className="seg-btn" aria-pressed={breath === 'dalam'} onClick={() => set('dalam')}>Napas dalam</button>
        <button className="seg-btn" aria-pressed={breath === 'tahan'} onClick={() => set(breath === 'tahan' ? 'normal' : 'tahan')}>{breath === 'tahan' ? 'Lepaskan' : 'Tahan napas'}</button>
      </div>
      <p className="readout" aria-live="polite">
        {breath === 'tahan' ? <Satu teks={`${hold} detik lagi menahan napas`}><span className="tb">{hold}</span>{' '}<span>detik lagi menahan napas</span></Satu> : breath === 'dalam' ? <><Satu teks="6 napas dalam per menit, berulang sampai Biasa dipilih"><span className="tb">6</span>{' '}<span>napas dalam per menit, berulang sampai Biasa dipilih</span></Satu><span className="breath-step" aria-hidden="true">{['Tarik napas', 'Tahan sebentar', 'Buang napas pelan'][step]}</span></> : <Satu teks={`${rate} napas per menit`}><span className="tb">{rate}</span>{' '}<span>napas per menit</span></Satu>}
      </p>
      <p className="small">Saat menarik napas, diafragma turun dan mendatar sehingga paru-paru mengembang. Saat membuang napas, diafragma naik kembali. Napas biasa saat istirahat sekitar 12 sampai 20 kali per menit.</p>
    </section>
  )
}

function DigestControls() {
  const digest = useStore((s) => s.digest)
  const stage = useAnim((a) => a.digestStage, 150)
  const done = digest.t >= 5
  const started = digest.t > 0
  useEffect(() => { if (started) document.querySelector('.stages li.is-now')?.scrollIntoView({ block: 'nearest' }) }, [stage, started])
  return (
    <section className="card anim-card">
      <h3>Perjalanan makanan</h3>
      <div className="row-btns">
        <button className="btn primary" onClick={() => useStore.setState({ digest: { playing: !digest.playing && !done, t: done ? 0 : digest.t } })}>
          {digest.playing ? <><IPause size={18} /> Jeda</> : <><IPlay size={18} /> {started && !done ? 'Lanjutkan' : 'Mulai'}</>}
        </button>
        <button className="btn" onClick={() => useStore.setState({ digest: { playing: true, t: 0.001 } })}><IReset size={18} /> Ulangi</button>
      </div>
      <ol className="stages">
        {DIGEST_STAGES.map((st, i) => (
          <li key={st.id} className={started && i === stage ? 'is-now' : started && (i < stage || done) ? 'is-done' : ''} aria-current={started && i === stage ? 'step' : undefined}>
            <Satu teks={`${st.nama}, ${st.waktu}. ${st.teks}`}>
              <span className="stage-name">{st.nama}</span>{' '}
              <span className="stage-time"><Teks s={st.waktu} /></span>{' '}
              <span className="stage-text"><Teks s={st.teks} /></span>
            </Satu>
          </li>
        ))}
      </ol>
      <p className="small">Animasi dipercepat. Seluruh perjalanan biasanya memakan sekitar 24 sampai 72 jam.</p>
    </section>
  )
}

const NERVE_TEXT = [
  'Reseptor di kulit tangan merasakan panas dan mengirim sinyal lewat saraf lengan ke sumsum tulang belakang.',
  'Sumsum tulang belakang langsung membalas: otot lengan diperintah menarik tangan. Inilah gerak refleks, terjadi sebelum otak sadar.',
  'Sinyal juga naik ke otak, baru kita merasakan “aduh, panas!”.',
  'Otak lalu mengirim perintah sadar ke tangan, misalnya mengibaskan atau meniup tangan.',
  'Selesai. Seluruh refleks hanya butuh sepersekian detik. Animasi ini diperlambat.',
]

function NerveControls() {
  const t0 = useStore((s) => s.nerve.t0)
  const phase = useAnim((a) => a.nervePhase, 100)
  return (
    <section className="card anim-card">
      <h3>Sinyal saraf</h3>
      <button className="btn primary hot" onClick={() => useStore.setState({ nerve: { t0: performance.now() / 1000 } })}>
        <IFlame size={18} /> {t0 ? 'Ulangi: sentuh benda panas' : 'Sentuh benda panas'}
      </button>
      <ol className="stages">
        {NERVE_TEXT.slice(0, 4).map((tx, i) => (
          <li key={i} className={t0 && phase === i ? 'is-now' : t0 && phase > i ? 'is-done' : ''} aria-current={t0 && phase === i ? 'step' : undefined}>
            <span className="stage-text">{tx}</span>
          </li>
        ))}
      </ol>
      {t0 && phase === 4 && <p className="small" aria-live="polite">{NERVE_TEXT[4]}</p>}
      <p className="small">Refleks adalah jalan pintas: sumsum tulang belakang bertindak dulu supaya tangan tidak terluka lebih parah.</p>
    </section>
  )
}

function LymphControls() {
  const pump = useStore((s) => s.lymphPump)
  return (
    <section className="card anim-card">
      <h3>Aliran limfa</h3>
      <p className="small">Butir hijau menunjukkan limfa yang mengalir pelan dari tungkai dan lengan ke kelenjar getah bening, lalu naik lewat saluran dada ke vena di bawah tulang selangka kiri.</p>
      <button className="btn primary" aria-pressed={pump} onClick={() => useStore.setState({ lymphPump: !pump })}>{pump ? 'Kembali diam' : 'Gerakkan otot'}</button>
      <p className="small" aria-live="polite">{pump ? 'Otot yang bergerak meremas pembuluh limfa, sehingga alirannya menjadi lebih cepat.' : 'Saat diam, limfa mengalir pelan karena tidak punya pompa sendiri.'}</p>
    </section>
  )
}

export const SENSES: { id: 'lihat' | 'dengar' | 'cium' | 'kecap' | 'raba'; nama: string; teks: string }[] = [
  { id: 'lihat', nama: 'Melihat', teks: 'Cahaya ditangkap retina, sinyalnya berjalan lewat saraf optik, bersilang di depan hipofisis, lalu tiba di lobus oksipital di belakang otak.' },
  { id: 'dengar', nama: 'Mendengar', teks: 'Getaran suara diubah rumah siput menjadi sinyal, lalu berjalan lewat saraf pendengaran ke batang otak dan lobus temporal.' },
  { id: 'cium', nama: 'Mencium', teks: 'Molekul bau menempel di atap rongga hidung, sinyalnya langsung naik ke bagian bawah lobus frontal dan pusat emosi, itu sebabnya bau mudah membangkitkan kenangan.' },
  { id: 'kecap', nama: 'Mengecap', teks: 'Kuncup pengecap di lidah mengirim sinyal lewat saraf ke batang otak, lalu ke otak besar.' },
  { id: 'raba', nama: 'Meraba', teks: 'Reseptor di kulit ujung jari mengirim sinyal lewat saraf lengan, naik di sumsum tulang belakang, lalu tiba di lobus parietal.' },
]

function SenseControls() {
  const sense = useStore((s) => s.sense)
  const cur = SENSES.find((x) => x.id === sense.id)
  return (
    <section className="card anim-card">
      <h3>Jalur sinyal ke otak</h3>
      <div className="seg seg-wrap" role="group" aria-label="Pilih indra">
        {SENSES.map((x) => <button key={x.id} className="seg-btn" aria-pressed={sense.id === x.id} onClick={() => useStore.setState({ sense: { id: x.id, t0: performance.now() / 1000 } })}>{x.nama}</button>)}
      </div>
      <p className="small" aria-live="polite">{cur ? cur.teks : 'Pilih satu indra untuk melihat sinyalnya berjalan ke otak.'}</p>
    </section>
  )
}
