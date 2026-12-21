import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { hasWebGL } from './lib/webgl.ts'
import { LabelLayer } from './ui/LabelLayer.tsx'
// mesin 3D dimuat terpisah supaya antarmuka dan layar muat tampil lebih dulu
const Scene = lazy(() => import('./three/Scene.tsx').then((m) => ({ default: m.Scene })))
import { useStore } from './state/store.ts'
import { useMedia } from './ui/hooks.ts'
import { TopBar, LayerDock, LayerControls, CamControls, SystemBar, SexSwitch, TourCard, Welcome, Loading } from './ui/Chrome.tsx'
import { OrganPanel, SystemPanel, SheetHeader } from './ui/Panels.tsx'
import { OrganList, LearnSheet, QuizSheet, SettingsSheet, MenuSheet } from './ui/Learn.tsx'
import { setSound } from './lib/sound.ts'
import { closeSystem, endTour } from './state/actions.ts'

const TEST = new URLSearchParams(location.search)
const SOFT = TEST.has('uji3d') || !hasWebGL()

export function App() {
  const mobile = useMedia('(max-width: 760px)')
  const sheet = useStore((s) => s.sheet)
  const selected = useStore((s) => s.selected)
  const system = useStore((s) => s.system)
  const sheetRef = useRef<HTMLElement>(null)
  const [, force] = useState(0)

  useEffect(() => { useStore.setState({ softMode: SOFT }) }, [])
  useEffect(() => { if (useStore.getState().sound) { const on = () => { setSound(true); window.removeEventListener('pointerdown', on) }; window.addEventListener('pointerdown', on) } }, [])

  // isi panel baru selalu dibaca dari atas
  useEffect(() => { if (sheetRef.current) sheetRef.current.scrollTop = 0 }, [sheet, selected, system])

  // ukur bagian layar yang tertutup panel supaya kamera menghindarinya
  useLayoutEffect(() => {
    const measure = () => {
      const W = window.innerWidth
      const H = window.innerHeight
      const cover = { right: 0, bottom: 0, left: 0, top: 0, bar: 0 }
      const top = document.querySelector('.topbar')?.getBoundingClientRect()
      if (top) cover.top = top.bottom
      const els = [sheetRef.current, document.querySelector('.tour') as HTMLElement | null].filter(Boolean) as HTMLElement[]
      for (const el of els) {
        const r = el.getBoundingClientRect()
        if (r.width === 0) continue
        // panel tinggi di sisi kanan menutup samping; panel rendah di bawah menutup bagian bawah
        if (r.left > W * 0.35 && (r.top < H * 0.35 || r.width < W * 0.7)) cover.right = Math.max(cover.right, W - r.left)
        else cover.bottom = Math.max(cover.bottom, Math.min(H - r.top, H * 0.62))
      }
      const sys = document.querySelector('.systembar')?.getBoundingClientRect()
      if (sys && sys.height) cover.bottom = Math.max(cover.bottom, H - sys.top)
      // di ponsel, pilihan model berada di atas bilah sistem; kaki model tidak boleh tertutup olehnya
      cover.bar = cover.bottom
      const sw = mobile ? document.querySelector('.sexswitch')?.getBoundingClientRect() : null
      if (sw && sw.height) cover.bottom = Math.max(cover.bottom, Math.max(cover.bar, 64) + 12 + sw.height)
      const dock = document.querySelector('.dock')?.getBoundingClientRect()
      if (dock && !mobile && dock.width && dock.bottom > H * 0.45) cover.left = Math.max(cover.left, dock.right)
      cover.top = Math.round(cover.top * (mobile ? 1 : 0.6))
      const prev = useStore.getState().cover
      if (Math.abs(prev.right - cover.right) > 2 || Math.abs(prev.bottom - cover.bottom) > 2 || Math.abs(prev.left - cover.left) > 2 || Math.abs(prev.top - cover.top) > 2 || Math.abs(prev.bar - cover.bar) > 2) {
        useStore.setState({ cover })
        const s = useStore.getState()
        const moved = Math.abs(prev.bottom - cover.bottom) + Math.abs(prev.right - cover.right) > 40
        if (moved && s.selected) s.cam({ kind: 'fly', organ: s.selected })
        else if (moved && !s.system && !s.tour.active) s.cam({ kind: 'reset' })
      }
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (sheetRef.current) ro.observe(sheetRef.current)
    const tour = document.querySelector('.tour')
    if (tour) ro.observe(tour)
    window.addEventListener('resize', measure)
    const id = setInterval(measure, 500)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); clearInterval(id) }
  })

  // Esc menutup panel atau tur
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const s = useStore.getState()
      if (s.welcome) return
      if (s.tour.active) endTour()
      else if (s.sheet === 'system') closeSystem()
      else if (s.sheet === 'organ') s.select(null)
      else if (s.sheet) s.setSheet(null)
      force((n) => n + 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={'app' + (mobile ? ' is-mobile' : '')}>
      <main className="stage" aria-label="Model tubuh manusia">
        <Suspense fallback={null}><Scene soft={SOFT} /></Suspense>
      </main>
      <LabelLayer />
      <TopBar mobile={mobile} />
      {!mobile && <LayerDock />}
      <SystemBar mobile={mobile} />
      <CamControls mobile={mobile} />
      <SexSwitch mobile={mobile} />
      {sheet && (
        <aside ref={sheetRef} className={'sheet sheet-' + sheet} data-block aria-label="Panel penjelasan">
          {mobile && <div className="grabber" aria-hidden="true" />}
          {sheet === 'organ' && <OrganPanel />}
          {sheet === 'system' && <SystemPanel />}
          {sheet === 'list' && <OrganList />}
          {sheet === 'learn' && <LearnSheet />}
          {sheet === 'quiz' && <QuizSheet />}
          {sheet === 'settings' && <SettingsSheet />}
          {sheet === 'menu' && <MenuSheet />}
          {sheet === 'layers' && (
            <div className="sheet-body" aria-labelledby="judul-lapisan">
              <SheetHeader id="judul-lapisan" kicker="Kupas sedikit demi sedikit" title="Lapisan tubuh" onClose={() => useStore.getState().setSheet(null)} />
              <LayerControls />
            </div>
          )}
        </aside>
      )}
      <TourCard />
      <Welcome soft={SOFT} />
      <Loading />
    </div>
  )
}
