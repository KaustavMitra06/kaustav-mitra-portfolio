import { duration, label } from './axis'
import { EDUCATION, LEADERSHIP, TERMS } from './career'
import { AWARDS } from './data'
import { onFirstVisible, revealStagger } from './motion'

/**
 * Education as its own section rather than a third bar on the chart.
 *
 * Twenty-eight courses across five semesters will not fit inside a row that
 * opens on hover, and the degree deserves more than a dashed line. Splitting
 * it out costs the chart its third span — the foot note there says in words
 * what the picture used to say, that the degree runs alongside both jobs.
 */

export function educationMarkup(): string {
  const terms = TERMS.map((t) => `
    <div class="term">
      <h4>${t.term}</h4>
      <span class="term-n">${t.courses.length} courses</span>
      <ul>${t.courses.map((c) => `
        <li>${c.code ? `<code>${c.code}</code>` : ''}${c.name ? `<span class="cname">${c.name}</span>` : ''}</li>`).join('')}
      </ul>
    </div>`).join('')

  const panel = (head: string, items: string) =>
    `<div class="panel"><h3>${head}</h3><ul>${items}</ul></div>`

  return `
    <div class="edu" id="edu">
      <div class="edu-top">
        <div class="edu-cell">
          <p class="edu-degree">${EDUCATION.degree}</p>
          <p class="edu-school">${EDUCATION.school}</p>
          <p class="edu-when">${label(EDUCATION.from)} — ${label(EDUCATION.to)} · ${duration(EDUCATION.from, EDUCATION.to)}</p>
          <ul class="minors">${EDUCATION.minors.map((m) => `<li>Minor · ${m}</li>`).join('')}</ul>
        </div>
        <div class="edu-cell">
          ${EDUCATION.body.map((p) => `<p class="edu-note">${p}</p>`).join('')}
        </div>
      </div>
      <div class="terms-head">
        <h3>Coursework</h3>
        <span>Every course taken, by semester.</span>
      </div>
      <div class="terms" id="terms">${terms}</div>
    </div>
    <div class="extra">
      ${panel('Leadership', LEADERSHIP.map((l) => `<li><span>${l.org}</span><span>${l.role}</span></li>`).join(''))}
      ${panel('Awards', AWARDS.map((a) => `<li><span>${a}</span></li>`).join(''))}
    </div>`
}

export function mountEducation(root: ParentNode): void {
  const terms = root.querySelector<HTMLElement>('#terms')
  if (!terms) return
  const cards = [...terms.querySelectorAll<HTMLElement>('.term')]
  onFirstVisible(terms, () => revealStagger(cards, 70), 0.15)
}
