// Suara latar lembut: dengung rendah dan detak jantung yang mengikuti irama di layar.
// Mati secara bawaan; hanya menyala setelah pengguna menekan sakelar.
import { animState } from '../three/animState.ts'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let timer: number | null = null
let lastBeat = 0

function thump(at: number, strong: boolean) {
  if (!ctx || !master) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(strong ? 62 : 54, at)
  o.frequency.exponentialRampToValueAtTime(34, at + 0.16)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(strong ? 0.55 : 0.32, at + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2)
  o.connect(g).connect(master)
  o.start(at)
  o.stop(at + 0.22)
}

export function setSound(on: boolean) {
  if (on) {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AC) return
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = 0.35
      master.connect(ctx.destination)
      const drone = ctx.createOscillator()
      const dg = ctx.createGain()
      const lp = ctx.createBiquadFilter()
      drone.type = 'triangle'
      drone.frequency.value = 55
      lp.type = 'lowpass'
      lp.frequency.value = 180
      dg.gain.value = 0.05
      drone.connect(lp).connect(dg).connect(master)
      drone.start()
    }
    void ctx.resume()
    if (timer == null) {
      timer = window.setInterval(() => {
        if (!ctx) return
        const period = 60 / Math.max(40, animState.bpm)
        const t = ctx.currentTime
        if (t - lastBeat >= period) {
          lastBeat = t
          thump(t + 0.02, true)
          thump(t + 0.02 + period * 0.28, false)
        }
      }, 40)
    }
  } else {
    if (timer != null) { clearInterval(timer); timer = null }
    void ctx?.suspend()
  }
}
