import { ME } from './data'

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

/** HH:MM where he is. `en-GB` for the 24-hour clock, not for the spelling. */
export function localTime(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: ME.timezone,
  }).format(now)
}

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
      ? `<a class="cc-cta" data-cta="resume" href="${resume}" target="_blank" rel="noopener">Résumé <span class="cc-cta-note">PDF</span></a>`
      : '',
    `<a class="cc-cta" data-cta="github" href="${ME.github}" target="_blank" rel="noopener">GitHub</a>`,
    `<a class="cc-cta" data-cta="linkedin" href="${ME.linkedin}" target="_blank" rel="noopener">LinkedIn</a>`,
  ].filter(Boolean).join('')

  return `
    <div id="contact-card">
      <figure class="cc-portrait">
        <img src="${ME.portrait}" alt="${ME.name}" width="720" height="1080"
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
        </div>

        <div class="cc-facts">
          ${fact('Based in', ME.location)}
          ${fact('Local time', `${localTime()} ET`, 'cc-clock')}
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
    let revert: number | undefined
    const done = (text: string): void => {
      label.textContent = text
      copy.classList.add('is-done')
      clearTimeout(revert)
      revert = setTimeout(() => {
        label.textContent = 'Copy'
        copy.classList.remove('is-done')
      }, 1400)
    }
    copy.addEventListener('click', () => {
      // Optional chaining on `clipboard` itself, not just `writeText`: the
      // whole object is absent on an insecure origin, and reading through
      // it is what would throw.
      const wrote = navigator.clipboard?.writeText(ME.email)
      if (!wrote) { selectAddress(link); done('Select & copy'); return }
      // A rejected promise is the permission case, which looks the same to
      // the visitor as no API at all.
      wrote.then(() => done('Copied'), () => { selectAddress(link); done('Select & copy') })
    })
  }

  // The clock is the one value on the card that is true only for an instant.
  // A minute is the smallest unit it prints, so a minute is how often it is
  // worth recomputing; anything faster is work nobody can see.
  const clock = card.querySelector<HTMLElement>('#cc-clock')
  if (clock) setInterval(() => { clock.textContent = `${localTime()} ET` }, 60_000)
}
