/**
 * One scale for the experience chart, and all the date maths that reads it.
 *
 * Everything that draws against time — the bars, the year gridlines, the
 * today-marker — imports from here, so they cannot disagree about where a
 * month sits. Dates are 'YYYY-MM' strings: there is no time zone to get
 * wrong, and no date library to ship.
 */

export const AXIS_FROM = 2022
export const AXIS_TO = 2029

/** The labelled years, left to right. */
export const YEARS: number[] = Array.from(
  { length: AXIS_TO - AXIS_FROM },
  (_, i) => AXIS_FROM + i,
)

/** A bar narrower than this is unreadable, and a reversed range must still draw. */
const MIN_WIDTH = 1

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const parse = (ym: string): [number, number] => {
  const [y, m] = ym.split('-').map(Number)
  return [y ?? AXIS_FROM, m ?? 1]
}

/** The current month, as the same 'YYYY-MM' the data uses. */
export function now(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** A month as a fractional year, so January and December are not the same point. */
export function toYear(ym: string): number {
  const [y, m] = parse(ym)
  return y + (m - 1) / 12
}

/**
 * Where a month falls on the scale, 0–100.
 *
 * Clamped: `now()` is read at render, so once the clock passes AXIS_TO an
 * open-ended role would emit width: 107% and push its bar out of the track
 * and the page out of its own no-sideways-scroll guarantee.
 */
export function pct(ym: string): number {
  const raw = ((toYear(ym) - AXIS_FROM) / (AXIS_TO - AXIS_FROM)) * 100
  return Math.min(100, Math.max(0, raw))
}

export function label(ym: string): string {
  const [y, m] = parse(ym)
  return `${MONTHS[m - 1] ?? MONTHS[0]} ${y}`
}

/** Whole months between two points, as "4 yrs 11 mos" — never rounded to years. */
export function duration(from: string, to: string | null): string {
  const [fy, fm] = parse(from)
  const [ty, tm] = parse(to ?? now())
  const months = Math.max(0, (ty - fy) * 12 + (tm - fm))
  const years = Math.floor(months / 12)
  const rest = months % 12
  const parts: string[] = []
  if (years) parts.push(`${years} yr${years > 1 ? 's' : ''}`)
  if (rest) parts.push(`${rest} mo${rest > 1 ? 's' : ''}`)
  return parts.join(' ') || '1 mo'
}

/**
 * A bar's geometry on the scale. `left` and `width` are percentages; `open`
 * means it has no end date and should be drawn trailing off rather than
 * stopping, so it does not read as having finished.
 */
export function span(from: string, to: string | null): { left: number; width: number; open: boolean } {
  const left = pct(from)
  const right = pct(to ?? now())
  return { left, width: Math.max(MIN_WIDTH, right - left), open: to === null }
}
