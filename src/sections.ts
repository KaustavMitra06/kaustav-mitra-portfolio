import { AWARDS, ME, PROJECTS, ROSTER, SKILLS } from './data'
import { assemble } from './crew'
import { isStill, onFirstVisible, revealStagger } from './motion'

/**
 * Everything below the hero. The crew keeps working: they assemble the project
 * cards, place the roles onto the formation, and sort the skills into columns —
 * so the page is always being built slightly ahead of the reader.
 */

function section(id: string, index: string, title: string, lede: string, body: string): string {
  return `
    <section class="band" id="${id}">
      <header class="band-head reveal">
        <p class="band-index"><b>${index}</b><i></i></p>
        <h2 class="band-title">${title}</h2>
        <p class="band-lede">${lede}</p>
      </header>
      ${body}
    </section>`
}

export function sectionsMarkup(): string {
  const projects = PROJECTS.map((p) => `
    <article class="project">
      <div class="project-body">
        <p class="project-index">${p.index}</p>
        <h3 class="project-title">${p.title}</h3>
        <p class="project-blurb">${p.blurb}</p>
        <ul class="tags">${p.tags.map((t) => `<li>${t}</li>`).join('')}</ul>
        <a class="cta" href="${p.href}" target="_blank" rel="noopener">Open ${p.title}</a>
      </div>
      <div class="project-metric" aria-hidden="true">
        <span class="project-metric-value">${p.metric}</span>
        <span class="project-metric-label">${p.metricLabel}</span>
      </div>
    </article>`).join('')

  const roster = ROSTER.map((r) => `
    <li class="role">
      <span class="role-no">${r.no} ${r.position}</span>
      <span class="role-org">${r.org}</span>
      <span class="role-detail">${r.detail}</span>
      <span class="role-when">${r.when}</span>
    </li>`).join('')

  const skills = SKILLS.map((g) => `
    <div class="skill-group">
      <h3 class="skill-head">${g.group}</h3>
      <ul class="tags">${g.items.map((i) => `<li>${i}</li>`).join('')}</ul>
    </div>`).join('')

  return [
    section('work', '01', 'Selected Work',
      'Four things that shipped, with what they actually do rather than what they were built with.',
      `<div class="projects" id="projects">${projects}</div>`),

    section('experience', '02', 'The Team Sheet',
      'He keeps goal and captains a side, so the record is a formation. Every line of it is exactly true.',
      `<ol class="roster" id="roster">${roster}</ol>
       <ul class="awards">${AWARDS.map((a) => `<li>${a}</li>`).join('')}</ul>`),

    section('skills', '03', 'What He Works With',
      'Sorted the way he would reach for them, not alphabetically.',
      `<div class="skills" id="skills-grid">${skills}</div>`),

    `<section class="band band-contact" id="contact">
      <header class="band-head reveal">
        <p class="band-index"><b>04</b><i></i></p>
        <h2 class="band-title">Let’s Talk</h2>
        <p class="band-lede">Open to 2027 internships and new-grad roles in machine learning, perception and applied research.</p>
      </header>
      <div class="contact-grid reveal">
        <a class="contact-card" href="mailto:${ME.email}">
          <span class="contact-kind">Email</span><span class="contact-value">${ME.email}</span>
        </a>
        <a class="contact-card" href="${ME.github}" target="_blank" rel="noopener">
          <span class="contact-kind">GitHub</span><span class="contact-value">KaustavMitra06</span>
        </a>
        <a class="contact-card" href="${ME.linkedin}" target="_blank" rel="noopener">
          <span class="contact-kind">LinkedIn</span><span class="contact-value">kaustavxmitra</span>
        </a>
      </div>
      <footer class="footer">
        <p>${ME.name} · ${ME.location}</p>
        <p class="footer-note">Built from black by seven agents. No tracking, no cookies, no three-dimensional anything.</p>
      </footer>
    </section>`,
  ].join('')
}

/** Wire the crew and the reveals to the sections once they are in the DOM. */
export function mountSections(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('.reveal').forEach((el) => {
    onFirstVisible(el, () => el.classList.add('is-in'), 0.15)
  })

  const projects = root.querySelector<HTMLElement>('#projects')
  if (projects) {
    const cards = [...projects.querySelectorAll<HTMLElement>('.project')]
    onFirstVisible(projects, () => {
      assemble(projects, cards, PROJECTS.map((p) => ({ name: p.agent, color: p.color })))
    }, 0.25)
  }

  const roster = root.querySelector<HTMLElement>('#roster')
  if (roster) {
    const rows = [...roster.querySelectorAll<HTMLElement>('.role')]
    onFirstVisible(roster, () => {
      if (isStill()) { rows.forEach((r) => r.classList.add('is-in')); return }
      revealStagger(rows, 70)
    }, 0.2)
  }

  const skills = root.querySelector<HTMLElement>('#skills-grid')
  if (skills) {
    const groups = [...skills.querySelectorAll<HTMLElement>('.skill-group')]
    onFirstVisible(skills, () => revealStagger(groups, 90), 0.2)
  }
}
