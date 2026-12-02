import { CATEGORY_VISUAL, PROJECT_ENTRIES, PROJECT_VISUAL, techMark, type ProjectEntry } from './projects'
import { UNIVERSAL } from './tools'
import { assemble } from './crew'
import { isStill, onFirstVisible } from './motion'

/**
 * The project explorer.
 *
 * A featured pane on the left with an abstract visual for whatever the project
 * actually does, the write-up on the right, and a list of every project below
 * it — so it is obvious at a glance that there are six of them and which one
 * you are looking at. Previous/next, a live counter, arrow keys.
 *
 * Self-contained: no images, no dependencies, no network. Everything is driven
 * by PROJECT_ENTRIES, and a link that is not supplied simply is not rendered.
 */

const LINK_LABEL: Record<string, string> = {
  demo: 'Live Demo',
  video: 'Demo Video',
  github: 'Source',
  caseStudy: 'Case Study',
}

export function explorerMarkup(): string {
  const list = PROJECT_ENTRIES.map((p, i) => `
    <li>
      <button class="pick" type="button" data-i="${i}" aria-pressed="${i === 0}">
        <span class="pick-no">${String(i + 1).padStart(2, '0')}</span>
        <span class="pick-name">${p.title}</span>
        <span class="pick-cat">${p.categoryLabel}</span>
      </button>
    </li>`).join('')

  return `
    <div class="explorer" id="explorer">
      <div class="explorer-main">
        <figure class="stageview" id="ex-stage">
          <span class="stageview-badge" id="ex-badge"></span>
          <div class="stageview-art" id="ex-art"></div>
          <figcaption class="stageview-metric">
            <span class="stageview-metric-value" id="ex-metric"></span>
            <span class="stageview-metric-label" id="ex-metriclabel"></span>
          </figcaption>
        </figure>
        <div class="readout" id="ex-read">
          <p class="readout-cat" id="ex-cat"></p>
          <h3 class="readout-title" id="ex-title"></h3>
          <p class="readout-desc" id="ex-desc" aria-live="polite"></p>
          <ul class="stack" id="ex-tech"></ul>
          <div class="readout-links" id="ex-links"></div>
        </div>
      </div>
      <div class="explorer-bar">
        <button class="arrow" type="button" id="ex-prev" aria-label="Previous project">
          <svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
        </button>
        <span class="counter"><b id="ex-now">01</b> <i>/</i> <span id="ex-total">06</span></span>
        <button class="arrow" type="button" id="ex-next" aria-label="Next project">
          <svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
        </button>
        <span class="explorer-hint">Six projects — pick one</span>
      </div>
      <ol class="picklist" id="ex-list">${list}</ol>
    </div>`
}

export function mountExplorer(root: ParentNode): void {
  const explorer = root.querySelector<HTMLElement>('#explorer')
  if (!explorer) return

  const q = <T extends HTMLElement>(sel: string) => explorer.querySelector<T>(sel)!
  const art = q('#ex-art')
  const badge = q('#ex-badge')
  const metric = q('#ex-metric')
  const metricLabel = q('#ex-metriclabel')
  const cat = q('#ex-cat')
  const title = q('#ex-title')
  const desc = q('#ex-desc')
  const tech = q('#ex-tech')
  const links = q('#ex-links')
  const now = q('#ex-now')
  const picks = [...explorer.querySelectorAll<HTMLButtonElement>('.pick')]

  q('#ex-total').textContent = String(PROJECT_ENTRIES.length).padStart(2, '0')

  let active = -1

  function show(next: number) {
    const i = (next + PROJECT_ENTRIES.length) % PROJECT_ENTRIES.length
    if (i === active) return
    active = i
    const p = PROJECT_ENTRIES[i] as ProjectEntry

    // visual: a real screenshot if one was supplied, otherwise the category art
    art.classList.remove('is-in')
    art.innerHTML = p.image
      ? `<img src="${p.image}" alt="" width="320" height="220" loading="lazy">`
      : (p.visual && PROJECT_VISUAL[p.visual]) || CATEGORY_VISUAL[p.category]
    requestAnimationFrame(() => art.classList.add('is-in'))

    badge.textContent = p.category.toUpperCase()
    metric.textContent = p.metric
    metricLabel.textContent = p.metricLabel
    cat.textContent = p.categoryLabel
    title.textContent = p.title

    // the description arrives word by word out of a blur
    desc.replaceChildren()
    for (const word of p.description.split(' ')) {
      const span = document.createElement('span')
      span.className = 'word'
      span.textContent = `${word} `
      desc.appendChild(span)
    }
    const words = [...desc.querySelectorAll<HTMLElement>('.word')]
    if (isStill()) words.forEach((w) => w.classList.add('is-in'))
    else words.forEach((w, n) => setTimeout(() => w.classList.add('is-in'), n * 18))

    tech.replaceChildren()
    // UNIVERSAL is on every project, so as a chip it differentiates nothing.
    // It still draws its wires in the graph, where "on everything" is the point.
    for (const t of p.tech.filter((x) => !UNIVERSAL.includes(x))) {
      const li = document.createElement('li')
      li.innerHTML = `${techMark(t)}<span>${t}</span>`
      tech.appendChild(li)
    }

    // only render links that exist
    links.replaceChildren()
    for (const [key, href] of Object.entries(p.links)) {
      if (!href) continue
      const a = document.createElement('a')
      a.className = 'cta'
      a.href = href
      a.target = '_blank'
      a.rel = 'noopener'
      a.textContent = LINK_LABEL[key] ?? key
      links.appendChild(a)
    }
    if (!links.children.length) {
      const note = document.createElement('p')
      note.className = 'readout-nolink'
      note.textContent = 'Ongoing team work — no public link'
      links.appendChild(note)
    }

    picks.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)))
    now.textContent = String(i + 1).padStart(2, '0')
  }

  picks.forEach((b, i) => b.addEventListener('click', () => show(i)))
  q('#ex-prev').addEventListener('click', () => show(active - 1))
  q('#ex-next').addEventListener('click', () => show(active + 1))
  explorer.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key
    if (k === 'ArrowRight') { e.preventDefault(); show(active + 1) }
    if (k === 'ArrowLeft') { e.preventDefault(); show(active - 1) }
  })

  /**
   * `#work/<slug>` selects a project, so a work node in section 04 can be a
   * real link rather than a scroll plus a hope: it survives a reload and it
   * can be shared. An unknown slug leaves the default selection alone.
   */
  function indexFromHash(): number {
    const m = /^#work\/([a-z0-9-]+)$/.exec(location.hash)
    if (!m) return -1
    return PROJECT_ENTRIES.findIndex((p) => p.slug === m[1])
  }

  /**
   * `#work/<slug>` is not an element id, so the browser scrolls nowhere on its
   * own. Without this the reader clicks a node in section 04 and the thing
   * that changed is three screens above them — the mirror of the failure the
   * design rejected (scrolling without selecting).
   */
  const band = explorer.closest('section')
  function reveal(): void {
    band?.scrollIntoView({ block: 'start' })
  }

  const fromHash = indexFromHash()
  show(fromHash >= 0 ? fromHash : 0)
  if (fromHash >= 0) requestAnimationFrame(reveal)

  window.addEventListener('hashchange', () => {
    const i = indexFromHash()
    if (i >= 0) { show(i); reveal() }
  })

  onFirstVisible(explorer, () => {
    assemble(
      explorer,
      [q('#ex-stage'), q('#ex-read'), q('#ex-list')],
      [
        { name: 'Preview', color: '#9AE6B4' },
        { name: 'Copy', color: '#6AA8FF' },
        { name: 'Index', color: '#FFB300' },
      ],
      { stagger: 110 },
    )
  }, 0.2)
}
