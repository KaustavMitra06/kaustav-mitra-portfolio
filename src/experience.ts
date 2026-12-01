import { onFirstVisible, revealStagger } from './motion'

/**
 * Experience as a time axis rather than a list.
 *
 * A list flattens the most interesting true thing here — that two engineering
 * roles have run concurrently since October 2024, alongside a degree. Drawn on
 * a shared scale, the overlap is visible without anyone claiming anything.
 *
 * Nothing is inferred except the Cornell span, which is read from "class of
 * 2028" and marked below as such.
 */

export interface Span {
  org: string
  role: string
  detail: string
  /** Inclusive month, 'YYYY-MM'. */
  from: string
  /** null means it is still running. */
  to: string | null
  kind: 'work' | 'study'
}

export const SPANS: Span[] = [
  {
    org: 'Cornell AutoBoat',
    role: 'AI Software Engineer',
    detail: 'Perception for an autonomous surface vessel — detection and navigation where the sensors are wet and the horizon moves.',
    from: '2024-10', to: null, kind: 'work',
  },
  {
    org: 'UW DAIS · DeepTracer',
    role: 'Senior Developer',
    detail: 'Deep-learning tooling for protein structure prediction, in a research group, since high school.',
    from: '2022-01', to: null, kind: 'work',
  },
  {
    org: 'Cornell University',
    role: 'B.S. Computer Science',
    detail: 'Class of 2028. CS 4300 information retrieval, CS 3110 functional programming.',
    from: '2024-08', to: '2028-05', kind: 'study',
  },
]

export const LEADERSHIP: { org: string; role: string }[] = [
  { org: 'American Red Cross', role: 'NW Youth Council Vice Chair' },
  { org: 'American Red Cross Club', role: 'President' },
]

const AXIS_FROM = 2022
const AXIS_TO = 2029

const toYear = (ym: string): number => {
  const [y, m] = ym.split('-').map(Number)
  return (y ?? AXIS_FROM) + ((m ?? 1) - 1) / 12
}
const pct = (year: number) => ((year - AXIS_FROM) / (AXIS_TO - AXIS_FROM)) * 100

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function label(ym: string): string {
  const [y, m] = ym.split('-').map(Number)
  return `${MONTHS[(m ?? 1) - 1]} ${y}`
}

/** Whole months between two points, as "3 yrs 2 mos". */
function duration(from: string, to: string | null): string {
  const [fy, fm] = from.split('-').map(Number)
  const now = new Date()
  const [ty, tm] = to ? to.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1]
  let months = ((ty ?? 0) - (fy ?? 0)) * 12 + ((tm ?? 0) - (fm ?? 0))
  if (months < 0) months = 0
  const years = Math.floor(months / 12)
  const rest = months % 12
  const parts: string[] = []
  if (years) parts.push(`${years} yr${years > 1 ? 's' : ''}`)
  if (rest) parts.push(`${rest} mo${rest > 1 ? 's' : ''}`)
  return parts.join(' ') || '1 mo'
}

export function experienceMarkup(): string {
  const ticks = Array.from({ length: AXIS_TO - AXIS_FROM }, (_, i) => AXIS_FROM + i)
    .map((y) => `<span class="tl-tick" style="left:${pct(y).toFixed(3)}%"><i></i><b>${y}</b></span>`)
    .join('')

  const rows = SPANS.map((s) => {
    const left = pct(toYear(s.from))
    const right = s.to ? pct(toYear(s.to)) : pct(toYear(`${new Date().getFullYear()}-${new Date().getMonth() + 1}`))
    const width = Math.max(2, right - left)
    const open = s.to === null
    return `
      <li class="tl-row tl-${s.kind}">
        <div class="tl-head">
          <p class="tl-org">${s.org}</p>
          <p class="tl-role">${s.role}</p>
          <p class="tl-when">
            <span>${label(s.from)} — ${s.to ? label(s.to) : 'present'}</span>
            <b>${duration(s.from, s.to)}</b>
          </p>
        </div>
        <div class="tl-track">
          <span class="tl-bar${open ? ' is-open' : ''}" style="left:${left.toFixed(3)}%;width:${width.toFixed(3)}%">
            <i class="tl-bar-fill"></i>
          </span>
        </div>
        <p class="tl-detail">${s.detail}</p>
      </li>`
  }).join('')

  const leadership = LEADERSHIP.map((l) =>
    `<li><span class="lead-org">${l.org}</span><span class="lead-role">${l.role}</span></li>`).join('')

  return `
    <div class="timeline" id="timeline">
      <div class="tl-axis" aria-hidden="true">${ticks}</div>
      <ol class="tl-rows">${rows}</ol>
      <p class="tl-foot">Two engineering roles have run side by side since October 2024. Cornell dates follow from the class of 2028.</p>
    </div>
    <div class="leadership">
      <h3 class="lead-head">Leadership</h3>
      <ul class="lead-list">${leadership}</ul>
    </div>`
}

export function mountExperience(root: ParentNode): void {
  const timeline = root.querySelector<HTMLElement>('#timeline')
  if (!timeline) return
  const rows = [...timeline.querySelectorAll<HTMLElement>('.tl-row')]
  onFirstVisible(timeline, () => revealStagger(rows, 110), 0.2)
}
