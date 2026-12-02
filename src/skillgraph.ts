import { createAgents, type Agent } from './crew'
import { isStill, onFirstVisible, onStillChange, rectIn, revealStagger } from './motion'
import { GROUPS, TOOLS, WIRES, WORK, colourOf, toolId, toolsOf, usedIn } from './tools'

/**
 * Section 04 — the tools, wired to the work that used them.
 *
 * Two layers. This file builds the HTML one: it owns every label, count and
 * link, at fixed px, with the work nodes as real anchors. The SVG wire layer
 * sits behind it and carries no text and no semantics, so it can be dropped
 * entirely on a phone without taking the content with it.
 *
 * That split is what lets one DOM serve both viewports: below 820px the rails
 * reflow to a stacked list and the wires simply are not drawn. Nothing is
 * rendered twice and hidden, so a screen reader meets each tool once.
 */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const attr = (s: string) => esc(s).replace(/"/g, '&quot;')

function toolRow(tool: string): string {
  const id = toolId(tool)
  const where = usedIn(tool)
  const links = where
    .map((w) => `<a href="${w.href}">${esc(w.short)}</a>`)
    .join('<i aria-hidden="true">·</i>')
  return `
    <li class="sg-tool-item">
      <button type="button" class="sg-tool" id="tool-${id}" data-tool-id="${id}"
              data-tool="${attr(tool)}" aria-describedby="sg-readout">
        <span class="sg-tool-name">${esc(tool)}</span>
        <span class="sg-count">${where.length}</span>
        <span class="sg-dot" style="background:${colourOf(tool)}" aria-hidden="true"></span>
      </button>
      <p class="sg-where">${links}</p>
    </li>`
}

function workNode(i: number): string {
  const w = WORK[i]!
  return `
    <li>
      <a class="sg-node" href="${w.href}" data-slug="${w.slug}" aria-describedby="sg-readout">
        <span class="sg-node-kind">${w.kind === 'role' ? 'Role' : 'Project'}</span>
        <span class="sg-node-label">${esc(w.label)}</span>
        <span class="sg-node-dot" aria-hidden="true"></span>
      </a>
    </li>`
}

export function skillGraphMarkup(): string {
  let rows = ''
  let seen = ''
  for (const tool of TOOLS) {
    const g = GROUPS.find((x) => x.items.includes(tool))!
    if (g.group !== seen) {
      seen = g.group
      rows += `<li class="sg-group" style="--g:${g.colour}">${esc(g.group)}</li>`
    }
    rows += toolRow(tool)
  }

  return `
    <div class="skillgraph" id="skillgraph">
      <div class="sg-rails" id="sg-rails">
        <div class="sg-side sg-side-tools">
          <p class="sg-head">the tools · ${TOOLS.length}</p>
          <ul class="sg-tools">${rows}</ul>
        </div>
        <div class="sg-side sg-side-work">
          <p class="sg-head">the work · ${WORK.length}</p>
          <ul class="sg-work">${WORK.map((_, i) => workNode(i)).join('')}</ul>
        </div>
      </div>
      <p class="sg-readout" id="sg-readout" aria-live="polite"></p>
      <p class="sg-note">${WIRES} wires, every one of them something he actually shipped.
        This page is built with Vite and TypeScript, and ships no runtime dependencies at all.</p>
    </div>`
}

/* ── selection ──────────────────────────────────────────────────────────── */

type Listener = (kind: 'tool' | 'work', key: string) => void
const listeners = new Set<Listener>()

/** The wire layer subscribes to this; without it, selection is still complete. */
export function onSelect(fn: Listener): void {
  listeners.add(fn)
}

let current = ''
let root: HTMLElement | null = null

function readout(): HTMLElement | null {
  return root?.querySelector<HTMLElement>('#sg-readout') ?? null
}

function paint(kind: 'tool' | 'work', key: string): void {
  if (!root) return
  root.querySelectorAll('.sg-tool.is-on, .sg-node.is-on').forEach((el) => el.classList.remove('is-on'))
  const sel = kind === 'tool'
    ? root.querySelector(`.sg-tool[data-tool-id="${key}"]`)
    : root.querySelector(`.sg-node[data-slug="${key}"]`)
  sel?.classList.add('is-on')
  for (const fn of listeners) fn(kind, key)
}

export function selectTool(tool: string): void {
  const id = toolId(tool)
  if (current === 'tool:' + id) return
  current = 'tool:' + id
  const where = usedIn(tool)
  const out = readout()
  if (out) {
    out.innerHTML = `<b>Tool · used in</b> ${esc(tool)}<span>${
      where.map((w) => esc(w.short)).join(' · ')}</span>`
  }
  paint('tool', id)
}

export function selectWork(slug: string): void {
  if (current === 'work:' + slug) return
  current = 'work:' + slug
  const w = WORK.find((x) => x.slug === slug)
  const out = readout()
  if (w && out) {
    out.innerHTML = `<b>${w.kind === 'role' ? 'Role' : 'Project'} · built from</b> ${esc(w.label)}<span>${
      toolsOf(slug).map(esc).join(' · ')}</span>`
  }
  paint('work', slug)
}

/* ── the wire layer ─────────────────────────────────────────────────────── */

/* The CSS breakpoint is max-width: 820px. Driving the JS off a separate
   (min-width: 821px) leaves 820.5px — reachable at browser zoom — matching
   neither, so the rails stay two-column with no wires between them. */
const NARROW = '(max-width: 820px)'

/** Measured from the laid-out HTML layer, never hard-coded. */
function wirePath(rails: HTMLElement, from: Element, to: Element): string {
  const a = rectIn(from, rails)
  const b = rectIn(to, rails)
  const x1 = a.x + a.w, y1 = a.y + a.h / 2
  const x2 = b.x, y2 = b.y + b.h / 2
  const dx = Math.max(40, (x2 - x1) * 0.45)
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + dx).toFixed(1)} ${y1.toFixed(1)} ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
}

let wires: SVGSVGElement | null = null

function drawWires(): void {
  if (!root || !wires) return
  const rails = root.querySelector<HTMLElement>('#sg-rails')!
  const box = rails.getBoundingClientRect()
  wires.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`)
  wires.style.width = `${box.width}px`
  wires.style.height = `${box.height}px`
  for (const w of wires.querySelectorAll<SVGPathElement>('.sg-wire')) {
    const dot = root.querySelector(`.sg-tool[data-tool-id="${w.dataset.toolId}"] .sg-dot`)
    const node = root.querySelector(`.sg-node[data-slug="${w.dataset.slug}"] .sg-node-dot`)
    if (!dot || !node) continue
    w.setAttribute('d', wirePath(rails, dot, node))
    const len = w.getTotalLength()
    w.style.strokeDasharray = `${len}`
    // Already drawn unless the opening routine is going to draw it.
    w.style.strokeDashoffset = w.dataset.pending === '1' && !isStill() ? `${len}` : '0'
  }
}

/** Reveal the wires: drawn in step on a capable machine, instant when still. */
export function drawIn(ms = 900): void {
  if (!wires) return
  const paths = [...wires.querySelectorAll<SVGPathElement>('.sg-wire')]
  paths.forEach((w, i) => {
    delete w.dataset.pending
    if (isStill()) { w.style.transition = 'none'; w.style.strokeDashoffset = '0'; return }
    w.style.transition = `stroke-dashoffset ${ms}ms cubic-bezier(.16,1,.3,1) ${i * 14}ms`
    w.style.strokeDashoffset = '0'
  })
}

function buildWires(): void {
  if (!root || wires) return
  const rails = root.querySelector<HTMLElement>('#sg-rails')!
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('id', 'sg-wires')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  let d = ''
  for (const tool of TOOLS) {
    for (const w of usedIn(tool)) {
      d += `<path class="sg-wire" data-tool-id="${toolId(tool)}" data-slug="${w.slug}"` +
           ` data-pending="1" stroke="${colourOf(tool)}" fill="none"/>`
    }
  }
  svg.innerHTML = d
  rails.prepend(svg)
  wires = svg
  drawWires()
}

function teardownWires(): void {
  wires?.remove()
  wires = null
}

function lightWires(kind: 'tool' | 'work', key: string): void {
  if (!wires) return
  for (const w of wires.querySelectorAll<SVGPathElement>('.sg-wire')) {
    const hit = kind === 'tool' ? w.dataset.toolId === key : w.dataset.slug === key
    w.classList.toggle('is-lit', hit)
  }
}

/* ── the crew ───────────────────────────────────────────────────────────── */

/**
 * Seven agents, one per work node.
 *
 * Not a number picked for flavour: with fewer, an agent gets reused inside a
 * single tour and arrives at one node still wearing the name it was given for
 * another — a visible lie about the data. Seven is also the hero's crew and
 * the footer's claim.
 */
const CREW: { name: string; color: string }[] = [
  { name: 'Wiring', color: '#9AE6B4' },
  { name: 'Trace', color: '#6AA8FF' },
  { name: 'Audit', color: '#FFB300' },
  { name: 'Check', color: '#FF6F91' },
  { name: 'Index', color: '#C792EA' },
  { name: 'Patch', color: '#7FD1AE' },
  { name: 'Verify', color: '#FF3D00' },
]

let crew: Agent[] = []
let timers: number[] = []

function cancelTour(): void {
  timers.forEach((t) => clearTimeout(t))
  timers = []
  crew.forEach((a) => { a.show(false); a.load(null) })
}

const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))

function wireFor(toolIdent: string, slug: string): SVGPathElement | null {
  return wires?.querySelector<SVGPathElement>(
    `.sg-wire[data-tool-id="${toolIdent}"][data-slug="${slug}"]`) ?? null
}

/**
 * Land short of the node. The agent's name tag starts ~14px to its right and
 * runs ~45px, which is exactly where the work label begins — park on the dot
 * and the tag covers the one thing this view must not hide.
 */
const SHORT = 58

/** Nothing tours until the visitor has actually reached the section. */
let armed = false

function tourTool(tool: string): void {
  cancelTour()
  if (!wires || isStill() || !armed) return
  const id = toolId(tool)
  const colour = colourOf(tool)
  // One agent per wire, all dispatched together. A single agent walking
  // GitHub's seven destinations in sequence took over two seconds.
  usedIn(tool).forEach((w, k) => {
    const path = wireFor(id, w.slug)
    const ag = crew[k % crew.length]
    if (!path || !ag) return
    const len = path.getTotalLength()
    const a = path.getPointAtLength(0)
    const mid = path.getPointAtLength(len * 0.55)
    const b = path.getPointAtLength(len)
    const t0 = k * 90
    later(() => {
      ag.tint(colour); ag.say(null); ag.at(a.x - 10, a.y - 10); ag.show(true); ag.load(tool)
    }, t0)
    later(() => ag.at(mid.x - 10, mid.y - 10, 240), t0 + 40)
    later(() => ag.at(b.x - SHORT, b.y - 11, 300), t0 + 280)
    // Set the tool down and get out of the way. Seven speech bubbles would
    // print over the seven labels, and the readout already names them all.
    later(() => ag.load(null), t0 + 620)
    later(() => ag.show(false), t0 + 1200)
  })
}

function tourWork(slug: string): void {
  cancelTour()
  if (!wires || isStill() || !armed) return
  const tools = toolsOf(slug)
  tools.forEach((tool, k) => {
    const path = wireFor(toolId(tool), slug)
    const ag = crew[k % crew.length]
    if (!path || !ag) return
    const len = path.getTotalLength()
    const a = path.getPointAtLength(0)
    const b = path.getPointAtLength(len)
    // AutoBoat has eight tools and the crew is seven. A reused agent waits for
    // its own previous delivery to finish instead of being hijacked mid-flight,
    // which dropped the chip it was already carrying.
    const lap = Math.floor(k / crew.length)
    const t0 = lap * 1400 + (k % crew.length) * 80
    later(() => {
      ag.tint(colourOf(tool)); ag.say(null); ag.at(a.x - 10, a.y - 10); ag.show(true); ag.load(tool)
    }, t0)
    /* Fan the landings vertically, not horizontally. Name tags are ~45px wide
       but only 21px tall (measured), so offsetting them 20px along x stacked
       eight of them into an unreadable pile. A 24px pitch down y clears the
       21px tag, and eight of them span 168px — still well inside the ~254px
       between this node's neighbours, so no tag reaches another node's label. */
    const slot = (k - (tools.length - 1) / 2) * 24
    later(() => ag.at(b.x - SHORT, b.y - 12 + slot, 420), t0 + 120)
    later(() => ag.load(null), t0 + 700)
    later(() => ag.show(false), t0 + 1300)
  })
}

/**
 * The opening routine: the crew lays the wires.
 *
 * One agent per work node, each flying its own wire while that wire draws in
 * step beneath it — the graph is built in front of the visitor rather than
 * appearing finished. `drawIn()` still runs for all 41; these seven are the
 * ones anybody watches.
 */
function layWires(): void {
  if (!wires) return
  if (isStill() || !crew.length) { drawIn(0); return }

  const lead: SVGPathElement[] = []
  for (const w of WORK) {
    const p = wires.querySelector<SVGPathElement>(`.sg-wire[data-slug="${w.slug}"]`)
    if (p) lead.push(p)
  }

  drawIn(900)
  lead.forEach((path, k) => {
    const ag = crew[k]
    if (!ag) return
    const len = path.getTotalLength()
    const a = path.getPointAtLength(0)
    const t0 = k * 14   // match drawIn's per-wire stagger
    later(() => {
      const tool = TOOLS.find((t) => toolId(t) === path.dataset.toolId)
      ag.tint(tool ? colourOf(tool) : '#FAFAFA')
      ag.say(null); ag.load(null)
      ag.at(a.x - 10, a.y - 10, 0)
      ag.show(true)
    }, t0)
    // Ride the wire as it draws: same 900ms, same easing.
    later(() => {
      const b = path.getPointAtLength(len)
      ag.at(b.x - SHORT, b.y - 11, 900)
    }, t0 + 30)
    later(() => ag.show(false), t0 + 1250)
  })
}

export function mountSkillGraph(host: ParentNode): void {
  const el = host.querySelector<HTMLElement>('#skillgraph')
  if (!el) return
  root = el
  const rails = el.querySelector<HTMLElement>('#sg-rails')!

  const pick = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return
    const tool = target.closest<HTMLElement>('.sg-tool')
    if (tool?.dataset.tool) { selectTool(tool.dataset.tool); return }
    const node = target.closest<HTMLElement>('.sg-node')
    if (node?.dataset.slug) selectWork(node.dataset.slug)
  }

  /* pointermove, not pointerover: a scroll that slides a different row under a
     stationary cursor also fires pointerover, and would steal the selection.
     That has bitten this codebase twice — once in the experience chart. */
  rails.addEventListener('pointermove', (e) => pick(e.target))
  rails.addEventListener('focusin', (e) => pick(e.target))
  // A tap fires pointerdown -> focus -> click. Selecting on pointerdown means a
  // tap on a tool reads out without needing a hover the device cannot give.
  rails.addEventListener('pointerdown', (e) => pick(e.target))

  onSelect(lightWires)
  onSelect((kind, key) => {
    if (kind === 'tool') {
      const tool = TOOLS.find((t) => toolId(t) === key)
      if (tool) tourTool(tool)
    } else {
      tourWork(key)
    }
  })

  /* The wires are decoration: above the breakpoint only, and torn down rather
     than hidden, so a phone never carries 41 paths it cannot use. */
  const narrow = matchMedia(NARROW)
  const sync = () => {
    if (narrow.matches) {
      cancelTour()
      teardownWires()
      return
    }
    buildWires()
    if (!crew.length) crew = createAgents(rails, CREW)
    // Rebuilt wires start unlit, so a selection made before the trip below the
    // breakpoint would come back showing a chosen tool with no evidence on it.
    const [kind, key] = current.split(':')
    if (kind && key) lightWires(kind as 'tool' | 'work', key)
  }
  sync()
  narrow.addEventListener('change', () => { sync(); if (!narrow.matches) drawIn(0) })

  const ro = new ResizeObserver(() => drawWires())
  ro.observe(rails)

  /* The reveal animates .sg-side from translateY(14px). A transform does not
     change layout size, so the ResizeObserver never fires and every wire would
     stay 14px low — more than half a row, enough to trace to the wrong tool. */
  rails.addEventListener('transitionend', (e) => {
    if ((e as TransitionEvent).propertyName === 'transform') drawWires()
  })

  // A reduced-motion switch mid-session must leave the wires drawn, not
  // half-drawn, and must not leave agents hanging in the air.
  onStillChange(() => { cancelTour(); drawWires() })

  const first = WORK[0]
  if (first) selectWork(first.slug)

  onFirstVisible(el, () => {
    revealStagger([...el.querySelectorAll<HTMLElement>('.sg-side')], 90)
    layWires()
    armed = true
  }, 0.15)
}
