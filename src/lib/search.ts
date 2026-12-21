// Pencarian organ yang memaafkan salah ketik, tetapi tetap ketat supaya kata acak tidak menemukan apa-apa.
import { ORGANS, type Organ } from '../data/organs.ts'

export function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Jarak Damerau-Levenshtein: huruf salah, hilang, lebih, atau tertukar. */
export function editDistance(a: string, b: string) {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

const tolerance = (len: number) => (len <= 3 ? 0 : len <= 5 ? 1 : len <= 9 ? 2 : 3)

export function wordScore(q: string, w: string): number | null {
  if (q === w) return 0
  if (q.length >= 3 && w.startsWith(q)) return 0.4
  const tol = tolerance(q.length)
  if (tol === 0) return null
  const dist = editDistance(q, w)
  if (dist <= tol) return dist
  if (w.length > q.length && q.length >= 4) {
    const pre = editDistance(q, w.slice(0, q.length))
    if (pre <= tol - 1) return pre + 0.75
  }
  return null
}

export function matchScore(query: string, keys: string[]): number | null {
  const q = normalize(query)
  if (!q) return null
  const qWords = q.split(' ')
  let best: number | null = null
  for (const key of keys) {
    const k = normalize(key)
    if (k === q || k.replace(/ /g, '') === q.replace(/ /g, '')) return 0
    const kWords = k.split(' ')
    let total = 0
    let ok = true
    for (const qw of qWords) {
      let wb: number | null = null
      for (const kw of kWords) {
        const s = wordScore(qw, kw)
        if (s !== null && (wb === null || s < wb)) wb = s
      }
      if (wb === null) { ok = false; break }
      total += wb
    }
    if (ok) {
      const score = total + 0.2 * Math.max(0, kWords.length - qWords.length)
      if (best === null || score < best) best = score
    }
  }
  return best
}

export function searchOrgans(query: string): Organ[] {
  const hits: { o: Organ; s: number }[] = []
  for (const o of ORGANS) {
    const s = matchScore(query, [o.nama, o.id.replace(/-/g, ' '), ...o.alias])
    if (s !== null) hits.push({ o, s })
  }
  hits.sort((a, b) => a.s - b.s || a.o.nama.localeCompare(b.o.nama, 'id'))
  if (!hits.length) return []
  const best = hits[0].s
  return hits.filter((h) => h.s <= best + 1.5).slice(0, 6).map((h) => h.o)
}
