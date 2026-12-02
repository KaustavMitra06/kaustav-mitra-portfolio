/**
 * The motion core.
 *
 * Everything animated on this site shares one requestAnimationFrame loop, and
 * every loop is suspended while its element is off screen. That is deliberate:
 * the previous version of this portfolio ran several independent rAF loops that
 * kept working whether or not anyone could see them, and on a machine without
 * GPU acceleration it rendered at 1.4 fps.
 *
 * Rules enforced here:
 *   - transform and opacity only, never layout properties
 *   - prefers-reduced-motion stops every loop and reveals every final state
 *   - animations are interruptible; a user gesture always wins
 */

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
export const coarsePointer = matchMedia('(pointer: coarse)')

let still = reduceMotion.matches
export const isStill = () => still

type Tick = (now: number) => void
const loops = new Set<Tick>()
let rafId = 0

function pump(now: number) {
  rafId = 0
  for (const fn of loops) {
    try { fn(now) } catch { /* one bad frame must not stop the rest */ }
  }
  if (loops.size) rafId = requestAnimationFrame(pump)
}

export function addLoop(fn: Tick) {
  loops.add(fn)
  if (!rafId) rafId = requestAnimationFrame(pump)
}

export function dropLoop(fn: Tick) {
  loops.delete(fn)
}

export function stopAllLoops() {
  for (const fn of [...loops]) dropLoop(fn)
}

/** Run `fn` every frame, but only while `el` is on screen. Returns a detacher. */
export function loopWhileVisible(el: Element, fn: Tick, threshold = 0): () => void {
  let running = false
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting && !running && !still) { running = true; addLoop(fn) }
      else if ((!e.isIntersecting || still) && running) { running = false; dropLoop(fn) }
    }
  }, { threshold })
  io.observe(el)
  return () => { io.disconnect(); if (running) { dropLoop(fn); running = false } }
}

/* An IntersectionObserver only calls back when a listed threshold is crossed,
   so asking it about an arbitrary ratio means listing a ladder of them. */
const LADDER = [0, .05, .1, .15, .2, .25, .3, .35, .4, .45, .5, .55, .6, .7, .8, .9, 1]

/**
 * Fire `fn` the first time `el` scrolls into view.
 *
 * `threshold` is a fraction of the ELEMENT — and an element taller than the
 * screen can never reach a high one. The contact card is 831px on a 375×667
 * phone, so tapping CONTACT in the nav landed it at top 336 with 331px
 * showing: ratio 0.40 against a demand of 0.55. The observer never fired, the
 * crew that opens the card never ran, and since every target it opens starts
 * at `opacity: 0`, the visitor arrived on a blank card and had to scroll
 * further down before anything appeared.
 *
 * So there is a second way to satisfy it, read against the SCREEN rather
 * than the element: a third of the screen being this one element also means
 * you are looking at it. Whichever comes first wins. For anything shorter
 * than the screen its own ratio always gets there first, so nothing above the
 * breakpoint changes.
 *
 * The screen rule is a flat fraction and not a function of `threshold`.
 * Deriving it gave the contact card 337px against a demand of 320 — it
 * passed, and then failed whenever a loaded machine landed the anchor scroll
 * a few pixels short. A trigger with 17px of margin is a trigger that works
 * on the machine you tested it on.
 */
const SCREENFUL = 0.35

export function onFirstVisible(el: Element, fn: () => void, threshold = 0.2): void {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      const screenful = e.rootBounds ? e.intersectionRect.height / e.rootBounds.height : 1
      if (e.intersectionRatio >= threshold || screenful >= SCREENFUL) {
        io.disconnect(); fn(); return
      }
    }
  }, { threshold: LADDER })
  io.observe(el)
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const easeOut = (u: number) => 1 - Math.pow(1 - u, 3)
export const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)

/** Position of `el` relative to `root`, in CSS pixels. */
export function rectIn(el: Element, root: Element) {
  const a = el.getBoundingClientRect()
  const b = root.getBoundingClientRect()
  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }
}

const stillListeners = new Set<(v: boolean) => void>()
export function onStillChange(fn: (v: boolean) => void) { stillListeners.add(fn) }

reduceMotion.addEventListener('change', (e) => {
  still = e.matches
  if (still) stopAllLoops()
  document.documentElement.classList.toggle('still', still)
  for (const fn of stillListeners) fn(still)
})
document.documentElement.classList.toggle('still', still)

/** Staggered reveal for a list of elements, honouring reduced motion. */
export function revealStagger(els: Element[], step = 55, cls = 'is-in') {
  if (still) { els.forEach((e) => e.classList.add(cls)); return }
  els.forEach((e, i) => setTimeout(() => e.classList.add(cls), i * step))
}
