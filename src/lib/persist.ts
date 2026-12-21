// Penyimpanan kecil di localStorage perangkat. Tidak ada data yang dikirim ke server.
const PREFIX = 'penjelajah-tubuh:'
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}
export function save(key: string, value: unknown) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)) } catch { /* penyimpanan penuh atau dimatikan */ }
}
