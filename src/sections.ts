import { contactMarkup, mountContact } from './contact'
import { ME } from './data'
import { educationMarkup, mountEducation } from './education'
import { experienceMarkup, mountExperience } from './experience'
import { explorerMarkup, mountExplorer } from './explorer'
import { onFirstVisible } from './motion'
import { mountSkillGraph, skillGraphMarkup } from './skillgraph'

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
  return [
    section('work', '01', 'Selected Work',
      'Six projects, described by what they actually do rather than what they were built with. Pick one.',
      explorerMarkup()),

    section('experience', '02', 'Experience',
      'Two engineering roles, running side by side since October 2024. Drawn on one scale so the overlap is visible rather than claimed.',
      experienceMarkup()),

    section('education', '03', 'Education',
      'The degree, the two minors, and every course taken — not a highlight reel.',
      educationMarkup()),

    section('skills', '04', 'What He Works With',
      'Twenty-seven tools, each wired to the work that actually used it. Hover one and the crew will show you where it went.',
      skillGraphMarkup()),

    `<section class="band band-contact" id="contact">
      <header class="band-head reveal">
        <p class="band-index"><b>05</b><i></i></p>
        <h2 class="band-title">Let’s Talk</h2>
        <p class="band-lede">Open to 2027 internships and new-grad roles in machine learning, perception and applied research.</p>
      </header>
      <div class="cc-stage">
        ${contactMarkup()}
        <footer class="footer">
          <p>${ME.name} · ${ME.location}</p>
          <p class="footer-note">Built from black by seven agents, at the hour the first tile up there is named after. No tracking, no cookies, no analytics — he has no idea you are here, which is exactly why the email is so large.</p>
        </footer>
      </div>
    </section>`,
  ].join('')
}

/** Wire the crew and the reveals to the sections once they are in the DOM. */
export function mountSections(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('.reveal').forEach((el) => {
    onFirstVisible(el, () => el.classList.add('is-in'), 0.15)
  })

  mountExplorer(root)

  mountExperience(root)

  mountEducation(root)

  mountSkillGraph(root)

  mountContact(root)
}
