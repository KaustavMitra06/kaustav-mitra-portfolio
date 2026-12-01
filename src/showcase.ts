import type { Project } from './data'
import { PROJECTS } from './data'
import { iconSvg } from './icons'
import { assemble } from './crew'
import { isStill, onFirstVisible } from './motion'

/**
 * The project showcase: a deck of plates with one on top, and the writing
 * beside it. Changing project flips the deck and re-reveals the blurb word by
 * word.
 *
 * This is a native rebuild of a React/framer-motion component. The behaviour is
 * the same — stacked cards, tilted dead ones, a bounce on the live one,
 * blurred word stagger, prev/next/open — but it is about a hundred lines of
 * DOM and CSS rather than React, Next.js, framer-motion and Tailwind. Adding
 * those would have put back roughly the 1.7 MB this rebuild just removed.
 *
 * Deliberate differences from the original:
 *   - no autoplay, so there is no 5-second loop needing a pause control
 *   - zero border radius and the vermillion accent, to match this site
 *   - the deck is keyboard-operable and announces changes politely
 */

const TILT = [-7, 5, -4, 6, -3, 4]      // fixed, not random: it must not change on re-render

export function showcaseMarkup(): string {
  const plates = PROJECTS.map((p, i) => `
    <li class="plate" data-i="${i}" aria-hidden="${i === 0 ? 'false' : 'true'}">
      <span class="plate-icon">${iconSvg(p.icon)}</span>
      <span class="plate-metric">${p.metric}</span>
      <span class="plate-name">${p.title}</span>
    </li>`).join('')

  return `
    <div class="showcase" id="showcase">
      <div class="showcase-deck">
        <ul class="deck" id="deck" aria-hidden="true">${plates}</ul>
      </div>
      <div class="showcase-read">
        <p class="showcase-index" id="sc-index"></p>
        <h3 class="showcase-title" id="sc-title"></h3>
        <p class="showcase-kind" id="sc-kind"></p>
        <p class="showcase-quote" id="sc-quote" aria-live="polite"></p>
        <ul class="tags" id="sc-tags"></ul>
        <div class="showcase-controls">
          <button class="chip" id="sc-prev" aria-label="Previous project">Previous</button>
          <button class="chip" id="sc-next" aria-label="Next project">Next</button>
          <a class="cta" id="sc-open" href="#" target="_blank" rel="noopener">Open Project</a>
        </div>
        <ol class="showcase-dots" id="sc-dots" aria-label="Choose a project"></ol>
      </div>
    </div>`
}

export function mountShowcase(root: ParentNode): void {
  const showcase = root.querySelector<HTMLElement>('#showcase')
  if (!showcase) return

  const deck = showcase.querySelector<HTMLElement>('#deck')!
  const plates = [...deck.querySelectorAll<HTMLElement>('.plate')]
  const indexEl = showcase.querySelector<HTMLElement>('#sc-index')!
  const titleEl = showcase.querySelector<HTMLElement>('#sc-title')!
  const kindEl = showcase.querySelector<HTMLElement>('#sc-kind')!
  const quoteEl = showcase.querySelector<HTMLElement>('#sc-quote')!
  const tagsEl = showcase.querySelector<HTMLElement>('#sc-tags')!
  const openEl = showcase.querySelector<HTMLAnchorElement>('#sc-open')!
  const dotsEl = showcase.querySelector<HTMLElement>('#sc-dots')!

  const dots = PROJECTS.map((p, i) => {
    const li = document.createElement('li')
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'dot'
    b.setAttribute('aria-label', p.title)
    b.setAttribute('aria-pressed', String(i === 0))
    b.addEventListener('click', () => go(i))
    li.appendChild(b)
    dotsEl.appendChild(li)
    return b
  })

  let active = 0

  function paintDeck() {
    plates.forEach((plate, i) => {
      const offset = (i - active + PROJECTS.length) % PROJECTS.length
      const live = offset === 0
      plate.classList.toggle('is-live', live)
      plate.setAttribute('aria-hidden', String(!live))
      plate.style.zIndex = String(PROJECTS.length - offset)
      if (live) {
        plate.style.transform = 'rotate(0deg) scale(1)'
        plate.style.opacity = '1'
      } else {
        const tilt = TILT[i % TILT.length] ?? 0
        const depth = Math.min(offset, 3)
        plate.style.transform = `rotate(${tilt}deg) scale(${(1 - depth * 0.035).toFixed(3)}) translateY(${depth * 8}px)`
        plate.style.opacity = String(Math.max(0.18, 0.7 - depth * 0.18))
      }
    })
  }

  /** The quote arrives word by word, unblurring — the one flourish worth keeping. */
  function paintQuote(text: string) {
    quoteEl.replaceChildren()
    const words = text.split(' ')
    for (const word of words) {
      const span = document.createElement('span')
      span.className = 'word'
      span.textContent = `${word} `
      quoteEl.appendChild(span)
    }
    if (isStill()) {
      quoteEl.querySelectorAll('.word').forEach((w) => w.classList.add('is-in'))
      return
    }
    const spans = [...quoteEl.querySelectorAll<HTMLElement>('.word')]
    spans.forEach((span, i) => setTimeout(() => span.classList.add('is-in'), i * 20))
  }

  function go(next: number) {
    active = (next + PROJECTS.length) % PROJECTS.length
    const p = PROJECTS[active] as Project
    indexEl.textContent = p.index
    titleEl.textContent = p.title
    kindEl.textContent = `${p.metric} · ${p.metricLabel}`
    openEl.href = p.href
    openEl.textContent = `Open ${p.title}`
    tagsEl.replaceChildren()
    for (const tag of p.tags) {
      const li = document.createElement('li')
      li.textContent = tag
      tagsEl.appendChild(li)
    }
    dots.forEach((d, i) => d.setAttribute('aria-pressed', String(i === active)))
    paintDeck()
    paintQuote(p.blurb)
    // a short lift on the plate that just came forward
    const live = plates[active]
    if (live && !isStill()) {
      live.classList.remove('is-bumped')
      void live.offsetWidth
      live.classList.add('is-bumped')
    }
  }

  showcase.querySelector('#sc-prev')!.addEventListener('click', () => go(active - 1))
  showcase.querySelector('#sc-next')!.addEventListener('click', () => go(active + 1))
  deck.parentElement!.addEventListener('click', () => go(active + 1))
  showcase.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'ArrowRight') { e.preventDefault(); go(active + 1) }
    if ((e as KeyboardEvent).key === 'ArrowLeft') { e.preventDefault(); go(active - 1) }
  })

  go(0)

  // The crew builds the showcase before it is handed over, same as the hero.
  onFirstVisible(showcase, () => {
    const targets = [deck.parentElement as HTMLElement, showcase.querySelector<HTMLElement>('.showcase-read')!]
    assemble(showcase, targets, [
      { name: 'Deck', color: '#9AE6B4' },
      { name: 'Copy', color: '#6AA8FF' },
    ], { stagger: 120 })
  }, 0.25)
}
