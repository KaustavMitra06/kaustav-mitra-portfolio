import { onFirstVisible, revealStagger } from './motion'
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
    .map((w) => `<a href="${w.href}" tabindex="-1">${esc(w.short)}</a>`)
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

  const first = WORK[0]
  if (first) selectWork(first.slug)

  onFirstVisible(el, () => {
    revealStagger([...el.querySelectorAll<HTMLElement>('.sg-side')], 90)
  }, 0.15)
}
