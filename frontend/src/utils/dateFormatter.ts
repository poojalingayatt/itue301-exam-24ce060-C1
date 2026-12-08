const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar date as YYYY-MM-DD (avoids the UTC shift of toISOString). */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

export function addDaysISO(days: number, from: Date = new Date()): string {
  const d = new Date(from)
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

/** DD/MM/YYYY — the format required on appointment cards. */
export function formatDateDMY(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
}

/** "Tue, 14 Jul 2025" — for headings and summaries. */
export function formatDateLong(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** "Tue 14 Jul" */
export function formatDateShort(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** "09:30" → "9:30 AM" */
export function formatTime12h(slot: string): string {
  const [h, m] = slot.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:${pad(m)} ${suffix}`
}

export function isPastDate(iso: string): boolean {
  return iso < todayISO()
}

export function isToday(iso: string): boolean {
  return iso === todayISO()
}

/** True when the slot on today's date has already started. */
export function isSlotInPast(iso: string, slot: string): boolean {
  if (iso !== todayISO()) return iso < todayISO()
  const [h, m] = slot.split(':').map(Number)
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m
}

export function relativeDayLabel(iso: string): string {
  const today = todayISO()
  if (iso === today) return 'Today'
  if (iso === addDaysISO(1)) return 'Tomorrow'
  if (iso === addDaysISO(-1)) return 'Yesterday'
  return formatDateLong(iso)
}
