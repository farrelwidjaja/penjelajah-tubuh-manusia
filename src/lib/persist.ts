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

// Pilihan di layar sambutan juga disimpan di cookie, supaya tetap teringat
// di peramban yang membatasi localStorage.
const COOKIE = 'pt_sambutan'
export function welcomeSeen(): boolean {
  if (load<boolean>('sambutan-dilihat', false)) return true
  try { return document.cookie.split(';').some((c) => c.trim() === `${COOKIE}=1`) } catch { return false }
}
export function setWelcomeSeen(seen: boolean) {
  save('sambutan-dilihat', seen)
  try { document.cookie = `${COOKIE}=${seen ? 1 : 0}; max-age=${seen ? 31536000 : 0}; path=/; SameSite=Lax` } catch { /* cookie dimatikan */ }
}
