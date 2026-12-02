/**
 * The contract between the contact card's markup and the crew that assembles
 * it: the seven selectors, and a collector that refuses an incomplete set.
 *
 * It lives apart from `contact.ts` for one reason — `contact.ts` imports
 * `crew.ts` → `motion.ts`, which calls `matchMedia()` at module scope and so
 * cannot be imported by a Node-side test. This file touches no DOM API at
 * runtime (`ParentNode` is a type), so the rule below can be tested directly.
 *
 * The rule matters because of how the two halves fail together: every target
 * starts at `opacity: 0` in CSS and is opened only by `assemble()`, which
 * takes `specs.slice(0, targets.length)`. Collect six targets instead of
 * seven and the seventh never gets an agent, never gets `is-in`, and stays
 * invisible for good — with the suite still green. Refusing the set is how
 * that becomes loud instead of silent.
 */

/** In assembly order. `.footer` is a sibling of the card, not a child. */
export const TARGETS = [
  '.cc-portrait', '.cc-status', '.cc-mail',
  '.cc-facts', '.cc-seeking', '.cc-ctas', '.footer',
] as const

/**
 * Every target, or `null` if any one of them is missing.
 *
 * Null is a caller's cue to fail open — reveal everything and skip the crew —
 * never to proceed with a short list.
 */
export function collectTargets(stage: ParentNode): HTMLElement[] | null {
  const found: HTMLElement[] = []
  for (const sel of TARGETS) {
    const el = stage.querySelector<HTMLElement>(sel)
    if (!el) return null
    found.push(el)
  }
  return found
}
