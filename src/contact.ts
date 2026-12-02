import { TARGETS, collectTargets } from './assembly'
import { localTime, zoneLabel } from './clock'
import { assemble, type AgentSpec } from './crew'
import { ME } from './data'
import { onFirstVisible, onStillChange } from './motion'

/**
 * A file in `public/`, addressed against the build's base.
 *
 * `vite.config.ts` sets `base: './'` so the site works from a subpath; a
 * root-absolute `/kaustav.jpg` would 404 there, taking the portrait and the
 * résumé with it.
 */
const asset = (file: string): string => import.meta.env.BASE_URL + file

/**
 * Section 05 — the contact card.
 *
 * One rule governs everything here: **the address is never gated.** It is in
 * the markup, selectable and clickable from the first frame, before any agent
 * arrives and whether or not the crew ever runs. The assembly animates the
 * reveal of content that is already present; it does not produce it.
 *
 * The second rule is that nothing in this file is a fact. Every value printed
 * comes from `ME`, so the claim and the rendering of it are readable from one
 * place, and a test can compare them.
 */

/**
 * Seven specs for seven targets, so `assemble()` never reuses an agent —
 * the rule section 04 learned the hard way, where a reused agent abandoned
 * one job mid-flight to start another. Names say what each one is carrying;
 * colours are the existing THINGS palette, and section 05 adds none.
 */
const CREW: AgentSpec[] = [
  { name: 'Frame', color: '#9AE6B4' },
  { name: 'Status', color: '#6AA8FF' },
  { name: 'Address', color: '#FFB300' },
  { name: 'Facts', color: '#FF6F91' },
  { name: 'Scope', color: '#C792EA' },
  { name: 'Links', color: '#7FD1AE' },
  { name: 'Sign', color: '#FF3D00' },
]

function fact(label: string, value: string, id?: string): string {
  return `<div class="cc-fact">
    <span class="cc-fact-k">${label}</span>
    <span class="cc-fact-v"${id ? ` id="${id}"` : ''}>${value}</span>
  </div>`
}

export function contactMarkup(): string {
  const { status, resume } = ME

  // The résumé sits second, right after the email: of the three secondary
  // links it is the only one a recruiter opens, and `explorer.ts`'s rule
  // applies — render what exists, nothing more.
  const ctas = [
    `<a class="cc-cta cc-cta-lead" data-cta="email" href="mailto:${ME.email}">Email him</a>`,
    resume
      ? `<a class="cc-cta" data-cta="resume" href="${asset(resume)}" target="_blank" rel="noopener">Résumé <span class="cc-cta-note">PDF</span></a>`
      : '',
    `<a class="cc-cta" data-cta="github" href="${ME.github}" target="_blank" rel="noopener">GitHub</a>`,
    `<a class="cc-cta" data-cta="linkedin" href="${ME.linkedin}" target="_blank" rel="noopener">LinkedIn</a>`,
  ].filter(Boolean).join('')

  return `
    <div id="contact-card">
      <figure class="cc-portrait">
        <img src="${asset(ME.portrait)}" alt="${ME.name}" width="720" height="1080"
             loading="lazy" decoding="async">
        <figcaption>${ME.location}</figcaption>
      </figure>

      <div class="cc-body">
        <p class="cc-status">
          <i class="cc-dot" aria-hidden="true"></i>
          <b>${status.open ? 'Available' : 'Not looking'}</b>
          <span>·</span>
          <span>${status.from}</span>
        </p>

        <div class="cc-mail">
          <a href="mailto:${ME.email}">${ME.email}</a>
          <button class="cc-copy" type="button" aria-label="Copy ${ME.email} to the clipboard">
            <span class="cc-copy-label">Copy</span>
          </button>
          <!-- The button's aria-label overrides its text as the accessible
               name and never changes, so the outcome is announced here
               instead. It matters most in the fallback case, which is the
               one case where the visitor has to act. -->
          <span class="cc-copy-status visually-hidden" role="status" aria-live="polite"></span>
        </div>

        <div class="cc-facts">
          ${fact('Based in', ME.location)}
          ${fact('Local time', `${localTime(ME.timezone)} ${zoneLabel(ME.timezone)}`, 'cc-clock')}
          ${fact('Graduating', ME.graduating)}
        </div>

        <div class="cc-seeking">
          <p class="cc-fact-k">Looking for</p>
          <ul>${ME.seeking.map((s) => `<li>${s}</li>`).join('')}</ul>
        </div>

        <div class="cc-ctas">${ctas}</div>
      </div>
    </div>`
}

/**
 * Select the address in the page so the visitor can copy it by hand.
 *
 * This is the whole fallback. `navigator.clipboard` needs a secure context,
 * and nothing guarantees one wherever this ends up hosted — so the button
 * must never throw, and must never leave someone with no way to get the
 * address. Selecting it is one keystroke short of the happy path.
 */
function selectAddress(link: HTMLElement): void {
  const sel = window.getSelection()
  if (!sel) return
  const range = document.createRange()
  range.selectNodeContents(link)
  sel.removeAllRanges()
  sel.addRange(range)
}

export function mountContact(root: ParentNode): void {
  const card = root.querySelector<HTMLElement>('#contact-card')
  if (!card) return

  const copy = card.querySelector<HTMLButtonElement>('.cc-copy')
  const label = copy?.querySelector<HTMLElement>('.cc-copy-label')
  const link = card.querySelector<HTMLElement>('.cc-mail a')
  if (copy && label && link) {
    const status = card.querySelector<HTMLElement>('.cc-copy-status')
    let revert: number | undefined
    const done = (text: string, announce: string): void => {
      label.textContent = text
      if (status) status.textContent = announce
      copy.classList.add('is-done')
      clearTimeout(revert)
      revert = setTimeout(() => {
        label.textContent = 'Copy'
        if (status) status.textContent = ''
        copy.classList.remove('is-done')
      }, 1400)
    }
    copy.addEventListener('click', () => {
      // Optional chaining on `clipboard` itself, not just `writeText`: the
      // whole object is absent on an insecure origin, and reading through
      // it is what would throw.
      const wrote = navigator.clipboard?.writeText(ME.email)
      const fell = `${ME.email} is selected — press Ctrl or Command and C to copy it.`
      if (!wrote) { selectAddress(link); done('Select & copy', fell); return }
      // A rejected promise is the permission case, which looks the same to
      // the visitor as no API at all.
      wrote.then(
        () => done('Copied', `Copied ${ME.email} to the clipboard.`),
        () => { selectAddress(link); done('Select & copy', fell) },
      )
    })
  }

  // The clock is the one value on the card that is true only for an instant.
  // A minute is the smallest unit it prints, so a minute is how often it is
  // worth recomputing; anything faster is work nobody can see.
  const clock = card.querySelector<HTMLElement>('#cc-clock')
  if (clock) {
    setInterval(() => {
      clock.textContent = `${localTime(ME.timezone)} ${zoneLabel(ME.timezone)}`
    }, 60_000)
  }

  const stage = card.closest<HTMLElement>('.cc-stage')
  const band = card.closest<HTMLElement>('.band-contact')
  const targets = stage && band ? collectTargets(stage) : null

  // Fail open. Everything the crew opens starts at `opacity: 0`, so any path
  // that skips the crew has to open it instead — otherwise a renamed
  // selector or a moved footer hides the card from everyone, permanently and
  // silently. The animation is the thing worth losing here; the content is
  // not.
  if (!stage || !band || !targets) {
    const host: ParentNode = stage ?? card.ownerDocument
    for (const sel of TARGETS) {
      host.querySelectorAll<HTMLElement>(sel).forEach((el) => el.classList.add('is-in'))
    }
    console.error('contact: the crew found %d of %d targets; revealed the card without them',
      TARGETS.filter((sel) => stage?.querySelector(sel)).length, TARGETS.length)
    return
  }

  // Watch the CARD, not the band. The band is the header plus the card plus
  // the footer, so 20% of it was satisfied by the header alone: measured, the
  // crew fired at scrollY 5100 with the card 13% on screen and had packed up
  // by the time it was fully in view. Nobody ever saw it get built. 0.55 of
  // the card is the point where it is unambiguously the thing you are looking
  // at. Same family as section 04's "toured off screen at page load".
  onFirstVisible(card, () => assemble(stage, targets, CREW), 0.55)

  // assemble() keeps its agents private and returns void, so a mid-flight
  // switch to reduced motion is cleaned up from the host: finish every
  // target and clear whatever is still in the air.
  onStillChange((still) => {
    if (!still) return
    targets.forEach((t) => t.classList.add('is-in'))
    stage.querySelectorAll('.agent, .marquee').forEach((el) => el.remove())
  })
}
