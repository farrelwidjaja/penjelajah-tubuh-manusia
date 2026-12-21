import { useEffect, useState } from 'react'
import { animState } from '../three/animState.ts'

export function useMedia(q: string) {
  const [m, setM] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches)
  useEffect(() => {
    const mq = matchMedia(q)
    const on = () => setM(mq.matches)
    mq.addEventListener('change', on)
    on()
    return () => mq.removeEventListener('change', on)
  }, [q])
  return m
}

/** Membaca nilai animasi beberapa kali per detik untuk ditampilkan. */
export function useAnim<T>(read: (a: typeof animState) => T, ms = 200): T {
  const [v, setV] = useState(() => read(animState))
  useEffect(() => {
    const id = setInterval(() => setV(read(animState)), ms)
    return () => clearInterval(id)
  }, [ms]) // eslint-disable-line react-hooks/exhaustive-deps
  return v
}
