import { Satu } from './Satu.tsx'
import { useEffect, useRef, useState } from 'react'
import { useStore, PEEL_ORDER } from '../state/store.ts'
import { LAYERS, SEX_NAMA, type LayerId } from '../data/types.ts'
import { SYSTEMS, SYSTEM_MAP, TOUR } from '../data/learn.ts'
import { ORGAN_MAP } from '../data/organs.ts'
import { searchOrgans } from '../lib/search.ts'
import { setWelcomeSeen } from '../lib/persist.ts'
import { Teks } from './Teks.tsx'
import { focusOrgan, openSystem, closeSystem, startTour, goTour, endTour, resetView, setSex } from '../state/actions.ts'
import { IPlus, IMinus, IReset, IRotate, IFlip, ISearch, IMenu, ILayers, ISettings, IHeart, IMap, IQuiz, IBook, IList, IClose, IXray } from './icons.tsx'

export function TopBar({ mobile }: { mobile: boolean }) {
  const [searchOpen, setSearchOpen] = useState(false)
  const sheet = useStore((s) => s.sheet)
  const setSheet = useStore((s) => s.setSheet)
  const toggle = (k: 'list' | 'learn' | 'quiz' | 'settings' | 'menu') => setSheet(sheet === k ? null : k)
  return (
    <header className="topbar" data-block>
      <a className="brand" href="/" aria-label="Penjelajah Tubuh Manusia 3D, halaman awal" onClick={(e) => { e.preventDefault(); location.reload() }}>
        <span className="brand-mark" aria-hidden="true"><IHeart size={20} /></span>
        <span className="brand-text">Penjelajah Tubuh Manusia 3D</span>
      </a>
      {!mobile && <Search />}
      <nav className="top-actions" aria-label="Menu utama">
        {mobile ? (
          <>
            <button className="icon-btn" aria-label="Cari organ" aria-expanded={searchOpen} onClick={() => setSearchOpen((v) => !v)}><ISearch /></button>
            <button className="icon-btn" aria-label="Buka menu" aria-expanded={sheet === 'menu'} onClick={() => toggle('menu')}><IMenu /></button>
          </>
        ) : (
          <>
            <button className="top-btn" onClick={startTour}><IMap size={18} /> Tur</button>
            <button className="top-btn" aria-pressed={sheet === 'quiz'} onClick={() => toggle('quiz')}><IQuiz size={18} /> Kuis</button>
            <button className="top-btn" aria-pressed={sheet === 'learn'} onClick={() => toggle('learn')}><IBook size={18} /> Belajar</button>
            <button className="top-btn" aria-pressed={sheet === 'list'} onClick={() => toggle('list')}><IList size={18} /> Daftar organ</button>
            <button className="icon-btn" aria-label="Pengaturan" aria-pressed={sheet === 'settings'} onClick={() => toggle('settings')}><ISettings /></button>
          </>
        )}
      </nav>
      {mobile && searchOpen && <div className="search-pop" data-block><Search autoFocus onDone={() => setSearchOpen(false)} /></div>}
    </header>
  )
}

export function Search({ autoFocus, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const res = q.trim() ? searchOrgans(q) : []
  const sex = useStore((s) => s.sex)
  const choose = (id: string) => { focusOrgan(id); setQ(''); setOpen(false); onDone?.() }
  return (
    <div className="search" role="search">
      <label className="search-field">
        <ISearch size={18} />
        <span className="sr-only">Cari organ</span>
        <input
          type="search"
          value={q}
          autoFocus={autoFocus}
          placeholder="Cari organ, misalnya jantung"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-expanded={open && !!q.trim()}
          aria-controls="hasil-cari"
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0) }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, res.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
            if (e.key === 'Enter' && res[active]) choose(res[active].id)
            if (e.key === 'Escape') { setQ(''); setOpen(false); onDone?.() }
          }}
        />
      </label>
      {open && q.trim() && (
        <div className="search-results" id="hasil-cari" role="listbox" data-block>
          {res.length ? res.map((o, i) => (
            <button key={o.id} role="option" aria-selected={i === active} className={'result' + (i === active ? ' is-active' : '')} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o.id)}>
              <Satu teks={`${o.nama}, ${o.sex && o.sex !== sex ? `ada di model ${SEX_NAMA[o.sex]}, pilih untuk berpindah` : LAYERS.find((l) => l.id === o.layer)!.nama}`}>
                <span className="result-name">{o.nama}</span>{' '}
                <span className="result-sub">{o.sex && o.sex !== sex ? `Ada di model ${SEX_NAMA[o.sex]}, pilih untuk berpindah` : LAYERS.find((l) => l.id === o.layer)!.nama}</span>
              </Satu>
            </button>
          )) : (
            <div className="empty">
              <p><strong>Tidak ada organ bernama “{q.trim()}”.</strong></p>
              <p className="small">Coba kata lain, misalnya:</p>
              <div className="chips">
                {['jantung', 'paru-paru', 'ginjal', 'otak'].map((w) => <button key={w} className="chip" onMouseDown={(e) => e.preventDefault()} onClick={() => setQ(w)}>{w}</button>)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Keadaan tiap lapisan seperti yang benar-benar terlihat di model. Satu sumber: lapisan dan mode tembus pandang di store. */
export function layerStatus(layers: Record<LayerId, boolean>, xray: boolean, id: LayerId): { teks: string; tampak: boolean } {
  if (!layers[id]) return { teks: 'mati', tampak: false }
  if (xray) return id === 'kulit' || id === 'otot' || id === 'tulang' ? { teks: 'tembus pandang', tampak: true } : { teks: 'tampak', tampak: true }
  if (id !== 'kulit' && layers.kulit) return { teks: 'tertutup kulit', tampak: false }
  if (id !== 'kulit' && id !== 'otot' && layers.otot) return { teks: 'tertutup otot', tampak: false }
  return { teks: 'tampak', tampak: true }
}

export function LayerControls() {
  const layers = useStore((s) => s.layers)
  const xray = useStore((s) => s.xray)
  const system = useStore((s) => s.system)
  const setLayer = useStore((s) => s.setLayer)
  const depth = PEEL_ORDER.findIndex((id) => layers[id])
  const peelVal = depth < 0 ? PEEL_ORDER.length - 1 : depth
  const outer = depth < 0 ? null : LAYERS.find((l) => l.id === PEEL_ORDER[depth])!
  const outerText = outer ? outer.nama + (xray && (outer.id === 'kulit' || outer.id === 'otot' || outer.id === 'tulang') ? ', tembus pandang' : '') : 'tidak ada'
  return (
    <div className="layer-controls">
      <label className="peel">
        <span className="peel-label"><Satu teks={`Lapisan terluar: ${outerText}`}>Lapisan terluar: <span className="tb">{outerText}</span></Satu></span>
        <input type="range" min={0} max={5} step={1} value={peelVal} aria-valuetext={`Lapisan terluar: ${outerText}`} onChange={(e) => useStore.getState().peel(Number(e.target.value))} />
      </label>
      <ul className="layer-list">
        {LAYERS.map((l) => {
          const st = layerStatus(layers, xray, l.id)
          return (
            <li key={l.id}>
              <label className={'layer-toggle' + (st.tampak ? '' : ' is-hidden')}>
                <input type="checkbox" checked={layers[l.id]} aria-label={`Lapisan ${l.nama.toLowerCase()}, ${st.teks === 'mati' ? 'dimatikan' : st.teks}`} onChange={(e) => setLayer(l.id, e.target.checked)} />
                <span className="sw" style={{ background: l.warna }} aria-hidden="true" />
                <span className="layer-name" aria-hidden="true">{l.nama}{' '}<span className="layer-state">{st.teks}</span></span>
              </label>
            </li>
          )
        })}
      </ul>
      <label className="switch xray">
        <input type="checkbox" checked={xray} onChange={(e) => useStore.getState().setXray(e.target.checked)} />
        <span className="track" aria-hidden="true" />
        <span><IXray size={18} /> Mode tembus pandang (X-ray)</span>
      </label>
      {system && <p className="small layer-note">{`Sistem ${SYSTEM_MAP[system].nama.toLowerCase()} disorot, bagian lain diredupkan.`}</p>}
    </div>
  )
}

export function LayerDock() {
  const [open, setOpen] = useState(true)
  return (
    <aside className={'dock' + (open ? '' : ' is-closed')} data-block aria-label="Lapisan tubuh">
      <button className="dock-head" aria-expanded={open} onClick={() => setOpen((v) => !v)}><ILayers size={18} /> Lapisan</button>
      {open && <LayerControls />}
    </aside>
  )
}

export function CamControls({ mobile }: { mobile: boolean }) {
  const autoRotate = useStore((s) => s.autoRotate)
  const cover = useStore((s) => s.cover)
  const sheet = useStore((s) => s.sheet)
  const cam = useStore((s) => s.cam)
  const tampak = useStore((s) => s.tampak)
  const seberang = tampak === 'depan' ? 'belakang' : tampak === 'belakang' ? 'depan' : tampak === 'kiri' ? 'samping kanan' : 'samping kiri'
  const style = mobile ? { bottom: `calc(${Math.max(cover.bar, 64)}px + 12px)` } : { right: `${cover.right + 16}px` }
  return (
    <div className="cam" data-block style={style} role="group" aria-label="Kendali kamera">
      <div className="tampak" aria-live="polite">{`Tampak ${tampak === 'depan' || tampak === 'belakang' ? tampak : 'samping ' + tampak}`}</div>
      <button className="icon-btn cam-btn" aria-label="Perbesar" onClick={() => cam({ kind: 'zoom', dir: 1 })}><IPlus /></button>
      <button className="icon-btn cam-btn" aria-label="Perkecil" onClick={() => cam({ kind: 'zoom', dir: -1 })}><IMinus /></button>
      <button className="icon-btn cam-btn" aria-label="Kembalikan tampilan" onClick={resetView}><IReset /></button>
      <button className="icon-btn cam-btn" aria-label={`Balik ke sisi seberang: tampak ${seberang}`} title={`Balik ke tampak ${seberang}`} onClick={() => cam({ kind: 'flip' })}><IFlip /></button>
      {(!mobile || !sheet) && <button className="icon-btn cam-btn" aria-label={autoRotate ? 'Matikan putar otomatis' : 'Nyalakan putar otomatis'} aria-pressed={autoRotate} onClick={() => useStore.getState().setSettings({ autoRotate: !autoRotate })}><IRotate /></button>}
    </div>
  )
}

/** Sakelar model laki-laki dan perempuan, selalu terlihat di tampilan utama. */
export function SexSwitch({ mobile }: { mobile: boolean }) {
  const sex = useStore((s) => s.sex)
  const sheet = useStore((s) => s.sheet)
  const tour = useStore((s) => s.tour.active)
  const cover = useStore((s) => s.cover)
  if (mobile && (sheet || tour)) return null
  const style = mobile
    ? { left: '12px', bottom: `calc(${Math.max(cover.bar, 64)}px + 12px)` }
    : { top: '80px', left: '16px' }
  return (
    <div className="sexswitch" data-block style={style} role="group" aria-label="Pilih model tubuh">
      {!mobile && <span className="sexswitch-note">Model</span>}
      <button aria-pressed={sex === 'l'} onClick={() => setSex('l')}>Laki-laki</button>
      <button aria-pressed={sex === 'p'} onClick={() => setSex('p')}>Perempuan</button>
    </div>
  )
}

export function SystemBar({ mobile }: { mobile: boolean }) {
  const system = useStore((s) => s.system)
  const sheet = useStore((s) => s.sheet)
  const tour = useStore((s) => s.tour.active)
  const tourDone = useStore((s) => s.tourDone)
  const coverRight = useStore((s) => s.cover.right)
  if (tour || (mobile && (sheet || tourDone))) return null
  const style = !mobile && coverRight ? { left: `calc((100% - ${coverRight}px) / 2)`, maxWidth: `calc(100% - ${coverRight}px - 32px)` } : undefined
  return (
    <nav className="systembar" data-block aria-label="Sistem tubuh" style={style}>
      {mobile && <button className="chip chip-layers" onClick={() => useStore.getState().setSheet('layers')}><ILayers size={16} /> Lapisan</button>}
      {SYSTEMS.map((s) => (
        <button key={s.id} className="chip" aria-pressed={system === s.id} onClick={() => (system === s.id ? closeSystem() : openSystem(s.id))}>{s.nama}</button>
      ))}
    </nav>
  )
}

export function TourCard() {
  const tour = useStore((s) => s.tour)
  const finished = useStore((s) => s.tourDone)
  const setFinished = (v: boolean) => useStore.setState({ tourDone: v })
  useEffect(() => { if (tour.active) useStore.setState({ tourDone: false }) }, [tour.active])
  if (!tour.active && !finished) return null
  if (finished) {
    return (
      <section className="tour" data-block aria-label="Tur selesai">
        <p className="kicker">Tur selesai</p>
        <h2>Kamu sudah berkeliling tubuh!</h2>
        <p>Sekarang jelajahi sendiri: putar model, kupas lapisan, atau uji ingatanmu lewat kuis.</p>
        <div className="row-btns">
          <button className="btn" onClick={() => setFinished(false)}>Jelajahi sendiri</button>
          <button className="btn primary" onClick={() => { setFinished(false); useStore.getState().setSheet('quiz') }}>Main kuis</button>
        </div>
      </section>
    )
  }
  const stop = TOUR[tour.step]
  const last = tour.step === TOUR.length - 1
  return (
    <section className="tour" data-block aria-label="Tur terpandu" aria-live="polite">
      <div className="tour-top">
        <p className="kicker">{`Pemberhentian ${tour.step + 1} dari ${TOUR.length}`}</p>
        <button className="icon-btn small" aria-label="Keluar dari tur" onClick={() => endTour()}><IClose size={18} /></button>
      </div>
      <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={TOUR.length} aria-valuenow={tour.step + 1} aria-label="Kemajuan tur"><span style={{ width: `${((tour.step + 1) / TOUR.length) * 100}%` }} /></div>
      <h2>{stop.judul}</h2>
      <p><Teks s={stop.teks} /></p>
      <div className="row-btns">
        <button className="btn" disabled={tour.step === 0} onClick={() => goTour(tour.step - 1)}>Kembali</button>
        <button className="btn" onClick={() => focusAndExit(stop.organ)}>Baca selengkapnya</button>
        <button className="btn primary" onClick={() => (last ? (endTour(), setFinished(true)) : goTour(tour.step + 1))}>{last ? 'Selesai' : 'Lanjut'}</button>
      </div>
    </section>
  )
}

function focusAndExit(id: string) {
  endTour(false)
  focusOrgan(id)
}

export function Welcome({ soft }: { soft: boolean }) {
  const welcome = useStore((s) => s.welcome)
  const ready = useStore((s) => s.ready)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (welcome && !d.open) d.showModal?.()
  }, [welcome])
  if (!welcome) return null
  const done = (tour: boolean) => {
    setWelcomeSeen(true)
    useStore.setState({ welcome: false })
    ref.current?.close?.()
    if (tour) startTour()
  }
  return (
    <dialog ref={ref} className="welcome" aria-labelledby="judul-sambutan" onCancel={(e) => { e.preventDefault(); done(false) }}>
      <p className="kicker">Selamat datang</p>
      <h2 id="judul-sambutan">Jelajahi tubuh manusia dari kulit sampai saraf</h2>
      <ul className="tips">
        <li><Satu teks="Putar model dengan menyeret, perbesar dengan cubit atau gulir."><span className="tb">Putar </span>model dengan menyeret, <span className="tb">perbesar </span>dengan cubit atau gulir.</Satu></li>
        <li><Satu teks="Kupas lapisan: kulit, otot, tulang, organ, pembuluh darah, dan saraf."><span className="tb">Kupas </span>lapisan: kulit, otot, tulang, organ, pembuluh darah, dan saraf.</Satu></li>
        <li><Satu teks="Klik organ untuk penjelasan bahasa sederhana dan fakta nyata."><span className="tb">Klik </span>organ untuk penjelasan bahasa sederhana dan fakta nyata.</Satu></li>
      </ul>
      {soft && <p className="small">Perangkat ini tidak bisa menampilkan 3D penuh, jadi model memakai mode gambar sederhana. Semua fitur tetap bisa dipakai.</p>}
      <p className={'model-state' + (ready ? ' is-ready' : '')} role="status">
        <span className="model-dot" aria-hidden="true" />
        {ready ? 'Model 3D sudah siap dijelajahi.' : 'Model 3D sedang disiapkan, tunggu sebentar.'}
      </p>
      <div className="row-btns">
        <button className="btn" onClick={() => done(false)}>Jelajahi sendiri</button>
        <button className="btn primary" onClick={() => done(true)} autoFocus>Mulai tur</button>
      </div>
    </dialog>
  )
}

export function Loading() {
  const ready = useStore((s) => s.ready)
  const stage = useStore((s) => s.loadStage)
  const [gone, setGone] = useState(false)
  // layar muat penuh hanya sampai kulit tampil; sisanya ditunjukkan oleh pita kecil
  const first = stage.n >= 1
  useEffect(() => { if (first) { const t = setTimeout(() => setGone(true), 450); return () => clearTimeout(t) } }, [first])
  return (
    <>
      {!gone && (
        <div className={'loading' + (first ? ' is-done' : '')} role="status" aria-live="polite">
          <div className="pulse" aria-hidden="true"><IHeart size={40} /></div>
          <p className="loading-title">Menyiapkan tubuh 3D</p>
          <p className="small">{stage.n === 0 ? 'Memuat mesin 3D. Biasanya hanya beberapa detik.' : 'Kulit sudah siap, bagian lain menyusul.'}</p>
        </div>
      )}
      {first && !ready && <p className="load-pill" role="status" aria-live="polite">{`${stage.teks} (${stage.n} dari ${stage.total})`}</p>}
    </>
  )
}

export function SelectedHint() {
  const hovered = useStore((s) => s.hovered)
  if (!hovered) return null
  return <div className="hover-hint" aria-hidden="true">{`${ORGAN_MAP[hovered].nama}: klik untuk penjelasan`}</div>
}
