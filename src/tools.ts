import { ROLES } from './career'
import { SKILLS } from './data'
import { PROJECT_ENTRIES } from './projects'

/**
 * The tool vocabulary, and the join between tools and the work that used them.
 *
 * This module is the only place that knows what a tool is. Every count the
 * graph shows is derived here from `PROJECT_ENTRIES` and `ROLES` — nothing is
 * typed by hand, because a hand-typed count is a claim that can drift away
 * from the thing it claims about.
 *
 * Two rules it enforces:
 *   - a tool with no use has no row (`TOOLS` filters on evidence)
 *   - a tool with no group is a test failure, not a grey fallback
 */

export interface WorkNode {
  slug: string
  label: string
  /** For the agent name tag and the readout — the tag is ~45px wide. */
  short: string
  kind: 'project' | 'role'
  /** Where clicking the node goes. */
  href: string
}

/** Group colours come from the THINGS palette; section 04 adds no new colour. */
const GROUP_COLOUR: Record<string, string> = {
  Languages: '#9AE6B4',
  'Machine Learning': '#6AA8FF',
  Web: '#FFB300',
  Platform: '#FF6F91',
}

export const GROUPS: { group: string; colour: string; items: string[] }[] = SKILLS.map((g) => ({
  group: g.group,
  colour: GROUP_COLOUR[g.group] ?? '',
  items: g.items,
}))

/** Short labels, in `PROJECT_ENTRIES` order, then the one role without a card. */
const SHORT: Record<string, string> = {
  asl: 'ASL',
  buzzer: 'Buzzer',
  florasense: 'FloraSense',
  spotify: 'Spotify',
  autoboat: 'AutoBoat',
  maze: 'Maze',
  deeptracer: 'DeepTracer',
}

/**
 * Seven nodes: the six Selected Work entries plus DeepTracer.
 *
 * Cornell AutoBoat is both a project card and a role. It is ONE node here,
 * sourced from its project entry, because that is where its detail lives and
 * where a click should land. Counting it twice would inflate every one of its
 * tools and break the one-agent-per-node guarantee the tours rely on.
 */
export const WORK: WorkNode[] = [
  ...PROJECT_ENTRIES.map((p) => ({
    slug: p.slug,
    label: p.title,
    short: SHORT[p.slug] ?? p.title,
    kind: 'project' as const,
    href: `#work/${p.slug}`,
  })),
  ...ROLES.filter((r) => r.tech?.length).map((r) => ({
    slug: r.id,
    label: r.org,
    short: SHORT[r.id] ?? r.org,
    kind: 'role' as const,
    href: '#experience',
  })),
]

const TECH_BY_SLUG = new Map<string, string[]>([
  ...PROJECT_ENTRIES.map((p) => [p.slug, p.tech] as [string, string[]]),
  ...ROLES.filter((r) => r.tech?.length).map((r) => [r.id, r.tech!] as [string, string[]]),
])

/** The tools one piece of work used. */
export function toolsOf(slug: string): string[] {
  return TECH_BY_SLUG.get(slug) ?? []
}

/** The work that used one tool, in `WORK` order. */
export function usedIn(tool: string): WorkNode[] {
  return WORK.filter((w) => toolsOf(w.slug).includes(tool))
}

export function groupOf(tool: string): string | undefined {
  return GROUPS.find((g) => g.items.includes(tool))?.group
}

export function colourOf(tool: string): string {
  return GROUPS.find((g) => g.items.includes(tool))?.colour ?? ''
}

/**
 * A DOM- and URL-safe id for a tool name.
 *
 * `C#`, `C`, `RAG / LLMs` and `Next.js` carry characters that break an
 * interpolated selector or silently match the wrong thing, so nothing ever
 * addresses a row by its display name. `#` becomes `-sharp` before the strip,
 * or `C#` and `C` would collide.
 */
export function toolId(tool: string): string {
  return tool
    .toLowerCase()
    .replace(/#/g, '-sharp')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Only tools the work actually used get a row. */
export const TOOLS: string[] = GROUPS.flatMap((g) => g.items).filter((t) => usedIn(t).length > 0)

export const WIRES: number = TOOLS.reduce((n, t) => n + usedIn(t).length, 0)

/**
 * Tools on every single node. Derived, not listed: "on everything" is the
 * useful fact in the graph, but as a chip on a project card it differentiates
 * nothing, so `explorer.ts` filters these out of the display.
 */
export const UNIVERSAL: string[] = TOOLS.filter((t) => usedIn(t).length === WORK.length)

/** Re-exported so the graph has one import for the whole vocabulary. */
export { MARK_KEY } from './projects'
