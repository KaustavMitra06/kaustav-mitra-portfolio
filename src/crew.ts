import { POINTER, iconSvg, type IconName } from './icons'
import { addLoop, dropLoop, easeInOut, easeOut, isStill, lerp, rectIn } from './motion'

/**
 * The crew: a set of labelled cursors that build things in front of the visitor.
 *
 * They are DOM elements moved with translate3d — seventeen by twenty pixels
 * each. The whole motif costs less per frame than a single particle system.
 */

export interface AgentSpec {
  name: string
  color: string
  cargo?: IconName
}

export interface Agent {
  el: HTMLElement
  spec: AgentSpec
  dot: HTMLElement
  talk: HTMLElement
  /** `ms` sets the transform transition; omit it to move with whatever is set. */
  at(x: number, y: number, ms?: number): void
  show(on: boolean): void
  haul(on: boolean): void
  party(on: boolean): void
  say(text: string | null): void
  /** Recolour the pointer and the name tag mid-flight. */
  tint(colour: string): void
  /** Carry a named tool as a text chip; null sets it down. */
  load(text: string | null): void
}

export function createAgents(host: HTMLElement, specs: AgentSpec[]): Agent[] {
  return specs.map((spec) => {
    const el = document.createElement('div')
    el.className = 'agent'
    el.style.color = spec.color
    el.setAttribute('aria-hidden', 'true')
    el.innerHTML =
      POINTER +
      (spec.cargo
        ? `<span class="agent-cargo">${iconSvg(spec.cargo)}</span>`
        : '') +
      `<span class="agent-load"></span>` +
      `<span class="agent-talk"></span><i class="agent-dot"></i>` +
      `<b class="agent-tag" style="background:${spec.color}">${spec.name}</b>`
    host.appendChild(el)
    const dot = el.querySelector<HTMLElement>('.agent-dot')!
    const talk = el.querySelector<HTMLElement>('.agent-talk')!
    const load = el.querySelector<HTMLElement>('.agent-load')!
    const tag = el.querySelector<HTMLElement>('.agent-tag')!
    return {
      el, spec, dot, talk,
      at(x, y, ms) {
        // Only touch the transition when a duration is asked for: assemble()
        // and the hero set their own, and must keep it.
        if (ms !== undefined) {
          el.style.transition = `transform ${ms}ms cubic-bezier(.16,1,.3,1), opacity .32s`
        }
        el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
      },
      tint(colour) { el.style.color = colour; tag.style.background = colour },
      load(text) {
        if (text === null) { el.classList.remove('is-loaded'); return }
        if (load.textContent !== text) load.textContent = text
        el.classList.add('is-loaded')
      },
      show(on) { el.classList.toggle('is-live', on) },
      haul(on) { el.classList.toggle('is-hauling', on) },
      party(on) { el.classList.toggle('is-party', on) },
      say(text) {
        if (text === null) { talk.classList.remove('is-on'); return }
        if (talk.textContent !== text) talk.textContent = text
        talk.classList.add('is-on')
      },
    }
  })
}

/** A selection box the agents drag around things, in an agent's own colour. */
export function createMarquee(host: HTMLElement): {
  el: HTMLElement
  snapTo(target: Element, color: string, pad?: number): void
  hide(): void
} {
  const el = document.createElement('div')
  el.className = 'marquee'
  el.setAttribute('aria-hidden', 'true')
  host.appendChild(el)
  return {
    el,
    snapTo(target, color, pad = 5) {
      const r = rectIn(target, host)
      el.style.left = `${r.x - pad}px`
      el.style.top = `${r.y - pad}px`
      el.style.width = `${r.w + pad * 2}px`
      el.style.height = `${r.h + pad * 2}px`
      el.style.borderColor = color
      el.classList.add('is-on')
    },
    hide() { el.classList.remove('is-on') },
  }
}

/**
 * The short routine used further down the page: agents fly in from outside the
 * frame, marquee one element each, wipe it open, and leave. All of them are in
 * the air at the same time — this is not a queue.
 */
export function assemble(
  host: HTMLElement,
  targets: HTMLElement[],
  specs: AgentSpec[],
  opts: { revealClass?: string; stagger?: number } = {},
): void {
  const revealClass = opts.revealClass ?? 'is-in'
  const stagger = opts.stagger ?? 95

  if (isStill()) { targets.forEach((t) => t.classList.add(revealClass)); return }

  const agents = createAgents(host, specs.slice(0, targets.length))
  const marquees = agents.map(() => createMarquee(host))
  const box = host.getBoundingClientRect()

  targets.forEach((target, i) => {
    const agent = agents[i]
    const marquee = marquees[i]
    if (!agent || !marquee) return
    const r = rectIn(target, host)
    const from = {
      x: i % 2 ? box.width + 50 : -50,
      y: i < targets.length / 2 ? -50 : box.height + 50,
    }
    agent.at(from.x, from.y)
    agent.show(true)
    requestAnimationFrame(() => {
      agent.el.style.transition = 'transform 760ms cubic-bezier(.16,1,.3,1), opacity 340ms'
      agent.at(r.x + 22, r.y + 24)
    })
    setTimeout(() => marquee.snapTo(target, agent.spec.color), 620 + i * stagger)
    setTimeout(() => target.classList.add(revealClass), 770 + i * stagger)
    setTimeout(() => marquee.hide(), 1480 + i * stagger)
    setTimeout(() => { agent.at(from.x, from.y); agent.show(false) }, 1680 + i * stagger)
    setTimeout(() => { agent.el.remove(); marquee.el.remove() }, 2600 + i * stagger)
  })
}

/**
 * Orbit maths for the opening huddle — a cluster that breathes and jostles
 * rather than sitting still, so it reads as deliberation rather than a holding
 * pattern.
 */
export function huddlePoint(
  i: number, count: number, t: number,
  centre: { x: number; y: number }, radius: number,
): { x: number; y: number } {
  const base = (i / count) * Math.PI * 2 - 0.6
  const angle = base + t * 0.0012
  const r = radius * (1 + Math.sin(t * 0.0042 + i) * 0.22)
  return { x: centre.x + Math.cos(angle) * r, y: centre.y + Math.sin(angle) * r * 0.8 }
}

/**
 * Where agent `i` stands in the smiley. Agents 0 and 1 are the eyes, set nearly
 * as wide as the mouth or it reads as scattered dots; 2–6 arc into a smile.
 * The mouth is squashed vertically so the face is wider than it is tall.
 */
export function facePoint(
  i: number, centre: { x: number; y: number }, radius: number,
): { x: number; y: number } {
  if (i === 0) return { x: centre.x - radius * 0.70, y: centre.y - radius * 0.60 }
  if (i === 1) return { x: centre.x + radius * 0.70, y: centre.y - radius * 0.60 }
  const k = (i - 2) / 4
  const rad = ((32 + k * 116) * Math.PI) / 180
  return { x: centre.x + Math.cos(rad) * radius, y: centre.y + Math.sin(rad) * radius * 0.70 }
}

export { addLoop, dropLoop, easeInOut, easeOut, lerp }
