import type { SystemId } from '../data/types.ts'

/** Organ kecil di dalam kepala yang, bila dipilih lewat pencarian atau daftar, ditampilkan seperti pemberhentian turnya:
 *  hanya sistemnya yang terang dan diberi label, organ lain disamarkan. Tanpa ini hipofisis tertutup mata, hidung, dan tengkorak,
 *  dan label otak, tonsil, atau tengkorak ikut tampil. */
export const FOCUS_SYS: Partial<Record<string, SystemId>> = { hipofisis: 'endokrin', hipotalamus: 'endokrin', pineal: 'endokrin' }

export function focusSystem(s: { tour: { active: boolean }; system: SystemId | null; selected: string | null }): SystemId | undefined {
  if (s.tour.active || s.system || !s.selected) return undefined
  return FOCUS_SYS[s.selected]
}
