import { YEARS, duration, label, now, pct, span } from './axis'
import { ROLES } from './career'
import { onFirstVisible, revealStagger } from './motion'

/**
 * Experience as a time axis rather than a list.
 *
 * A list flattens the most interesting true thing here — that two engineering
 * roles have run concurrently since October 2024. Drawn on a shared scale, the
 * overlap is visible without anyone claiming anything.
 *
 * The bar is deliberately self-describing: it carries its own start and end
 * date inside it, so the year header above is a convenience and not something
 * the reader has to trace back to. Gridlines run the full height of the plot
 * for the same reason — a bar floating in empty space encodes nothing.
 */

function axisMarkup(): string {
  return `<div class="chart-axis" aria-hidden="true">${
    YEARS.map((y) => { const a = `${pct(`${y}-01`).toFixed(3)}%`
      return `<span class="axis-year" style="left:${a};--at:${a}">${y}</span>` }).join('')
  }</div>`
}

function gridMarkup(): string {
  const lines = YEARS.map((y) => {
    const a = `${pct(`${y}-01`).toFixed(3)}%`
    return `<span class="grid-line" style="left:${a};--at:${a}"></span>`
  }).join('')
  const today = `${pct(now()).toFixed(3)}%`
  return `<div class="chart-grid" aria-hidden="true">${lines}<span class="grid-today" style="left:${today};--at:${today}"></span></div>`
}

export function experienceMarkup(): string {
  const rows = ROLES.map((r, i) => {
    const s = span(r.from, r.to)
    const at = `${s.left.toFixed(3)}%`
    const len = `${s.width.toFixed(3)}%`
    // left/width drive the horizontal chart; --at/--len let the mobile stylesheet
    // read the same two numbers down the page instead of across it.
    return `
      <li class="row" data-i="${i}">
        <div class="row-head" tabindex="0" role="button"
             aria-expanded="false" aria-controls="role-detail-${i}">
          <p class="row-org">${r.org}</p>
          <p class="row-role">${r.role}</p>
          <p class="row-dur">${label(r.from)} — ${r.to ? label(r.to) : 'present'} · ${duration(r.from, r.to)}</p>
        </div>
        <div class="track">
          <span class="bar${s.open ? ' is-open' : ''}" style="left:${at};width:${len};--at:${at};--len:${len}">
            <b>${label(r.from)}</b>
            <b>${r.to ? label(r.to) : 'Present'}</b>
          </span>
        </div>
        <div class="row-detail" id="role-detail-${i}" role="region" aria-label="${r.org}"><div><div class="detail-inner">
          <p class="detail-lede">${r.lede}</p>
          ${r.body.map((p) => `<p>${p}</p>`).join('')}
          ${r.result ? `<p><span class="row-result">${r.result}</span></p>` : ''}
        </div></div></div>
      </li>`
  }).join('')

  return `
    <div class="chart" id="chart">
      ${axisMarkup()}
      <div class="chart-plot">
        ${gridMarkup()}
        <ol class="rows">${rows}</ol>
      </div>
      <p class="chart-foot">Both roles are still running, and have overlapped since October 2024. The degree has run alongside them since August 2024 — it has a section of its own below.</p>
    </div>`
}

export function mountExperience(root: ParentNode): void {
  const chart = root.querySelector<HTMLElement>('#chart')
  if (!chart) return
  const rows = [...chart.querySelectorAll<HTMLElement>('.row')]
  onFirstVisible(chart, () => revealStagger(rows, 110), 0.2)

  /**
   * Selection is sticky, the same rule the hero collage uses: it stays until
   * another row is touched. Without that, a row flickers shut every time the
   * pointer crosses a gap on its way somewhere else.
   */
  const heads = rows.map((r) => r.querySelector<HTMLElement>('.row-head'))
  let active = -1
  function select(i: number) {
    if (i === active) return
    active = i
    rows.forEach((el, j) => el.classList.toggle('is-on', j === i))
    // aria-expanded belongs on the control, which is the head: once the chart
    // rotates the row is `display: contents` and cannot be focused at all.
    heads.forEach((h, j) => h?.setAttribute('aria-expanded', String(j === i)))
  }

  /**
   * Delegated, not per-row. On a phone the row is `display: contents` so it has
   * no box of its own — pointerenter would never fire on it. A delegated
   * listener bubbles from whichever child the pointer is over, so one listener
   * covers both layouts.
   *
   * `pointermove`, not `pointerover`: `pointerover` also fires when a scroll
   * slides a different row under a stationary cursor, which would yank the
   * selection away from whatever the keyboard had just focused.
   */
  const list = chart.querySelector<HTMLElement>('.rows')
  list?.addEventListener('pointermove', (e) => {
    const row = (e.target as Element | null)?.closest<HTMLElement>('.row')
    if (row) select(rows.indexOf(row))
  })

  /**
   * Touch taps fire pointerdown → pointerup → focus → click. The focus
   * listener opens the row, and a click handler that then read `active === i`
   * would immediately close it again — so the first tap on a phone did
   * nothing. Capture the selection as the gesture *begins* instead, and
   * delegate so a tap anywhere on the row (head or track) counts.
   */
  let wasOpen = false
  list?.addEventListener('pointerdown', (e) => {
    const row = (e.target as Element | null)?.closest<HTMLElement>('.row')
    wasOpen = !!row && rows.indexOf(row) === active
  })
  list?.addEventListener('click', (e) => {
    const row = (e.target as Element | null)?.closest<HTMLElement>('.row')
    if (!row) return
    select(wasOpen ? -1 : rows.indexOf(row))
    wasOpen = false
  })

  heads.forEach((el, i) => {
    el?.addEventListener('focus', () => select(i))
    el?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(active === i ? -1 : i) }
    })
  })
}
