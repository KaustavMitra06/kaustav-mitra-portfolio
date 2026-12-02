# Section 04 Wired Tool Graph — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace section 04's 21-chip tag grid with a two-layer graph that wires 27 tools to the 7 pieces of work that used them, cross-linked into section 01.

**Architecture:** An HTML layer owns every label, count and link (real `<a>`, fixed `px`, reflows to a stacked list below 820px); an SVG layer behind it owns only the wires and is not rendered below the breakpoint. A new `src/tools.ts` owns the canonical tool vocabulary, the group/colour table and the join over `PROJECT_ENTRIES` + the `deeptracer` role — so counts are derived, never typed. The existing `src/crew.ts` agents gain three small API additions and run the tours.

**Tech Stack:** Vite 6, TypeScript 5.7, zero runtime dependencies. Hand-built SVG. Playwright 1.49 for tests (data specs import source modules directly, as `tests/career.spec.ts` already does).

**Spec:** `docs/superpowers/specs/2026-12-01-skills-wiring-design.md`

## Global Constraints

- **Zero runtime dependencies.** No graph or animation library. `dependencies` in `package.json` stays absent.
- **Tokens unchanged:** `--bg #0A0A0A`, `--fg #FAFAFA`, `--muted #737373`, `--faint #8A8A8A`, `--accent #FF3D00`, `--line #262626`, `--line-lit #3D3D3D`. Zero border-radius, no shadows. Vermillion `#FF3D00` only for interaction.
- **Group colours, from the existing THINGS palette, no new colour:** Languages `#9AE6B4`, Machine Learning `#6AA8FF`, Web `#FFB300`, Platform `#FF6F91`.
- **There is no ungrouped state.** A tool with no group is a test failure, not a grey fallback.
- **One canonical spelling per tool: `'RAG / LLMs'`, never `'RAG'`.** Applies to `projects.ts`, `career.ts` and the groups alike.
- **British spelling**, third person, in all copy.
- **`pointermove`, never `pointerover`,** for hover selection. A scroll that slides a row under a stationary cursor fires `pointerover` and steals the selection.
- **`prefers-reduced-motion`:** no flight, no wire-drawing; wires render already-drawn and hover lights them instantly. Use `isStill()` / `onStillChange` from `src/motion.ts`.
- **The assertion is a test, not a runtime throw.** A throw on a static site blanks the page for a visitor; `npm run build` runs `tsc --noEmit` and `npm test` runs the suite, so a failing spec is the build gate.
- **Node set is exactly seven:** the six `PROJECT_ENTRIES` plus the `deeptracer` role. `Cornell AutoBoat` is one node, sourced from its project entry.

## Review Focus

Five failure modes the spec implies that no task's happy path exercises. Each has its test pinned to the task that owns the code.

1. **Tool names that are not selector-safe.** `C#`, `C`, `RAG / LLMs`, `Next.js` carry `#`, `/`, `.` and spaces. Interpolating them into a `querySelector` string or a URL hash breaks or silently mis-matches. Expected: every tool is addressable regardless of its name. — Task 2 and Task 5.
2. **Tap on a touch viewport.** The branch already shipped a bug where touch fired `pointerdown → focus → click` and the handlers cancelled each other. A tap on a tool row must light its wires and a tap on a work node must navigate. `hover()` in a spec does not test this. — Task 5 and Task 7.
3. **An unknown or malformed hash** (`#work/bogus`, `#work/`). Expected: section 01 shows its default project and nothing throws. — Task 4.
4. **Crossing 820px while a tour is in flight.** Agents are mid-transition on a layer that has just stopped being rendered. Expected: no orphaned agents, no error, the stacked list is interactive. — Task 7.
5. **Reduced motion switched on mid-tour.** `onStillChange` fires while agents are flying. Expected: loops stop, wires end up drawn, no agent is left visible. — Task 7.

---

## File Structure

| File | Responsibility |
|---|---|
| `src/tools.ts` | **new.** Canonical vocabulary, groups + colours, mark-key map, the 7 work nodes, and the derived join (`usedIn`, `toolsOf`, `WIRES`). The only place that knows what a tool is. |
| `src/skillgraph.ts` | **new.** Section 04: builds the HTML label layer and the SVG wire layer, owns hover/focus/tap selection, the readout, and the crew tours. |
| `src/projects.ts` | `tech` arrays corrected; `slug` added; `techMark` keyed through `tools.ts`. |
| `src/career.ts` | `tech` added to the `deeptracer` role only. |
| `src/data.ts` | `SKILLS` → 27 tools in four groups; dead `PROJECTS` removed. |
| `tests/portfolio.spec.ts` | Gains the sticky-header scroll-offset guard (Task 1). |
| `src/showcase.ts` | **deleted.** Imported by nothing; superseded by `explorer.ts`. |
| `src/explorer.ts` | Honours `#work/<slug>` on load and on `hashchange`; filters universal tools from the chip display. |
| `src/sections.ts` | Section 04 body becomes `skillGraphMarkup()`; new lede copy. |
| `src/crew.ts` | `tint`, `load`, and an optional duration on `at` added to the `Agent` interface. |
| `src/styles.css` | Graph styles; graph-scoped agent pointer scale; 820px reflow. |
| `tests/tools.spec.ts` | **new.** The vocabulary and join guards — the content-integrity tests. |
| `tests/skillgraph.spec.ts` | **new.** Rendering, selection, keyboard, tap, reflow, reduced motion. |

---

## Task 1: Correct the data and retire the dead copy

**Files:**
- Modify: `src/projects.ts` (the six `tech` arrays; add `slug`)
- Modify: `src/career.ts` (`tech` on `deeptracer`)
- Modify: `src/data.ts` (`SKILLS`; delete `PROJECTS` and the `Project` type)
- Modify: `src/styles.css` (one `scroll-margin-top` rule)
- Delete: `src/showcase.ts`
- Test: `tests/tools.spec.ts`, `tests/portfolio.spec.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `ProjectEntry` gains `slug: string`. `Role` gains `tech?: string[]`. `SKILLS: { group: string; items: string[] }[]` with 27 items across `Languages | Machine Learning | Web | Platform`.

Slugs: `asl`, `buzzer`, `florasense`, `spotify`, `autoboat`, `maze`.

- [ ] **Step 1: Write the failing test** in `tests/tools.spec.ts`

```ts
import { expect, test } from '@playwright/test'
import { PROJECT_ENTRIES } from '../src/projects'
import { ROLES } from '../src/career'
import { SKILLS } from '../src/data'

test('every project carries a slug, unique and URL-safe', () => {
  const slugs = PROJECT_ENTRIES.map((p) => p.slug)
  expect(slugs).toEqual(['asl', 'buzzer', 'florasense', 'spotify', 'autoboat', 'maze'])
  for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/)
})

test('the corrected facts are on the projects, and nothing was invented', () => {
  const by = (t: string) => PROJECT_ENTRIES.find((p) => p.slug === t)!.tech
  expect(by('asl')).toEqual(expect.arrayContaining(['TensorFlow', 'Tailwind', 'GitHub']))
  expect(by('buzzer')).toEqual(expect.arrayContaining(['GitHub Actions', 'Vitest', 'GitHub']))
  expect(by('spotify')).toEqual(expect.arrayContaining(['Vercel', 'Tailwind', 'GitHub']))
  expect(by('autoboat')).toEqual(expect.arrayContaining(['Docker', 'GitHub Actions', 'C', 'C#', 'GitHub']))
  // GitHub hosts all of it; GitHub Actions is only where CI was confirmed.
  expect(PROJECT_ENTRIES.every((p) => p.tech.includes('GitHub'))).toBe(true)
  expect(PROJECT_ENTRIES.filter((p) => p.tech.includes('GitHub Actions')).map((p) => p.slug))
    .toEqual(['buzzer', 'autoboat'])
  // Vite is only this site, so it is on none of the work.
  expect(PROJECT_ENTRIES.some((p) => p.tech.includes('Vite'))).toBe(false)
})

test('RAG is spelled one way everywhere', () => {
  const all = [...PROJECT_ENTRIES.flatMap((p) => p.tech), ...ROLES.flatMap((r) => r.tech ?? [])]
  expect(all).toContain('RAG / LLMs')
  expect(all).not.toContain('RAG')
})

test('only the DeepTracer role carries tech, and it includes Java', () => {
  const roles = Object.fromEntries(ROLES.map((r) => [r.id, r.tech]))
  expect(roles['autoboat']).toBeUndefined()
  expect(roles['deeptracer']).toEqual(['Python', 'TypeScript', 'Angular', 'Java', 'GitHub'])
})

test('the skills list is 27 tools in four groups, with no Vite claim', () => {
  expect(SKILLS.map((g) => g.group)).toEqual(['Languages', 'Machine Learning', 'Web', 'Platform'])
  const items = SKILLS.flatMap((g) => g.items)
  expect(items).toHaveLength(27)
  expect(new Set(items).size).toBe(27)
  expect(items).not.toContain('Vite')
  for (const t of ['IndexedDB', 'OAuth', 'Recharts', 'SVD', 'ROS', 'GitHub', 'Vitest']) {
    expect(items, t).toContain(t)
  }
  expect(SKILLS.find((g) => g.group === 'Machine Learning')!.items).toContain('SVD')
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx playwright test tests/tools.spec.ts --project=desktop`
Expected: FAIL — `slug` does not exist on `ProjectEntry`, `tech` does not exist on `Role`, `SKILLS` has 21 items.

- [ ] **Step 3: Apply the data changes**

`src/projects.ts` — add `slug: string` to the `ProjectEntry` interface and the six values above; extend `tech`:

| slug | `tech` |
|---|---|
| `asl` | PyTorch, CLIP, MediaPipe, Python, TensorFlow, Tailwind, GitHub |
| `buzzer` | React, TypeScript, IndexedDB, Cloudflare, GitHub Actions, Vitest, GitHub |
| `florasense` | Flask, Python, SVD, RAG / LLMs, GitHub |
| `spotify` | Next.js, TypeScript, OAuth, Recharts, Vercel, Tailwind, GitHub |
| `autoboat` | Python, PyTorch, ROS, Docker, GitHub Actions, C, C#, GitHub |
| `maze` | OCaml, GitHub |

`src/career.ts` — add `tech?: string[]` to the role type, populated on `deeptracer` only.

`src/data.ts` — `SKILLS` becomes: Languages `Python, TypeScript, Java, C, C#, OCaml`; Machine Learning `PyTorch, TensorFlow, CLIP, MediaPipe, RAG / LLMs, SVD`; Web `React, Next.js, Angular, Flask, Tailwind, Recharts, OAuth`; Platform `GitHub, GitHub Actions, Vitest, Vercel, Cloudflare, Docker, IndexedDB, ROS`.

- [ ] **Step 4: Fix the sticky-header scroll offset**

Pre-existing bug, folded in here on his instruction. On mobile the topbar wraps
to two rows and the anchor scroll does not account for it, so a nav click hides
the band's index number behind the header. Measured on a Pixel 5: topbar bottom
at 89px, band index top at 69px. Desktop is unaffected (56 vs 130). `--topbar-h`
is already measured at runtime in `main.ts` and consumed at `styles.css:148`;
nothing sets `scroll-margin-top`.

Write this failing test in `tests/portfolio.spec.ts`:

```ts
test('a nav click never parks a band heading under the sticky bar', async ({ page }) => {
  await page.goto('/')
  const skip = page.locator('button', { hasText: /SKIP INTRO/i })
  if (await skip.count()) await skip.first().click()
  for (const id of ['work', 'experience', 'education', 'skills', 'contact']) {
    await page.locator('.topbar nav a', { hasText: new RegExp(`^${id}$`, 'i') }).click()
    await page.waitForTimeout(900)
    const gap = await page.evaluate((i) => {
      const bar = document.querySelector('.topbar')!.getBoundingClientRect()
      const idx = document.querySelector(`#${i} .band-index`)!.getBoundingClientRect()
      return Math.round(idx.top - bar.bottom)
    }, id)
    expect(gap, `${id} heading is under the topbar`).toBeGreaterThanOrEqual(0)
  }
})
```

Run `npx playwright test tests/portfolio.spec.ts --project=mobile -g "sticky bar"`
and watch it fail (negative gap on the first band). Then add
`section.band { scroll-margin-top: var(--topbar-h); }` to `src/styles.css` and
re-run on **both** projects: `npx playwright test tests/portfolio.spec.ts -g "sticky bar"`.
Expected: PASS on desktop and mobile.

- [ ] **Step 5: Delete the dead copy**

Delete `src/showcase.ts`, and `PROJECTS` plus its `Project` interface from `src/data.ts`. Both are imported by nothing (`showcase.ts` is referenced by no module; `PROJECTS` only by `showcase.ts`). Confirm with `grep -rn "showcase\|PROJECTS" src/ index.html`.

- [ ] **Step 6: Run the tests and the typecheck**

Run: `npx playwright test tests/tools.spec.ts --project=desktop && npx playwright test && npm run build`
Expected: the 5 new data tests pass, the whole suite passes on both projects,
`tsc --noEmit` clean.

- [ ] **Step 7: Commit**

```bash
git add src/projects.ts src/career.ts src/data.ts src/styles.css tests/tools.spec.ts tests/portfolio.spec.ts
git rm src/showcase.ts
git commit -m "feat: correct project tech data, canonical tool vocabulary, retire dead showcase

Also fixes a pre-existing mobile bug: the topbar wraps to two rows on narrow
screens and nothing set scroll-margin-top, so a nav click parked each band's
index number behind the sticky header."
```

---

## Task 2: `src/tools.ts` — the vocabulary and the join

**Files:**
- Create: `src/tools.ts`
- Modify: `src/projects.ts` (`techMark` keys through `MARK_KEY`; add nine marks)
- Test: `tests/tools.spec.ts` (append)

**Interfaces:**
- Consumes: `PROJECT_ENTRIES` with `slug` and corrected `tech` (Task 1); `ROLES[].tech` (Task 1).
- Produces:

```ts
export interface WorkNode { slug: string; label: string; short: string; kind: 'project' | 'role'; href: string }
export const GROUPS: { group: string; colour: string; items: string[] }[]
export const WORK: WorkNode[]                 // 7, projects in PROJECT_ENTRIES order, deeptracer last
export const TOOLS: string[]                  // 27, group order, only tools with >=1 wire
export function groupOf(tool: string): string | undefined
export function colourOf(tool: string): string
export function usedIn(tool: string): WorkNode[]
export function toolsOf(slug: string): string[]
export function toolId(tool: string): string  // selector- and id-safe
export const WIRES: number                    // derived, 41
export const UNIVERSAL: string[]              // tools on every node — ['GitHub']
export const MARK_KEY: Record<string, string> // canonical tool name -> MARKS key
```

`toolId` is the answer to Review Focus 1: `C#` and `RAG / LLMs` cannot go into an interpolated selector. Slugify to `[a-z0-9-]+` and address rows by `#tool-<id>` / `data-tool-id`, never by the display name.

`href` is `#work/<slug>` for projects and `#experience` for `deeptracer`.

- [ ] **Step 1: Write the failing test** (append to `tests/tools.spec.ts`)

```ts
import { GROUPS, MARK_KEY, TOOLS, UNIVERSAL, WIRES, WORK, colourOf, groupOf, toolId, toolsOf, usedIn } from '../src/tools'
import { MARKS_KEYS } from '../src/projects'   // export the key list for this test

test('seven work nodes: six projects then the one role without a card', () => {
  expect(WORK).toHaveLength(7)
  expect(WORK.map((w) => w.slug)).toEqual(['asl', 'buzzer', 'florasense', 'spotify', 'autoboat', 'maze', 'deeptracer'])
  expect(WORK.filter((w) => w.kind === 'role').map((w) => w.slug)).toEqual(['deeptracer'])
  // AutoBoat is one node, sourced from the project entry, and clicks into section 01.
  expect(WORK.find((w) => w.slug === 'autoboat')!.href).toBe('#work/autoboat')
  expect(WORK.find((w) => w.slug === 'deeptracer')!.href).toBe('#experience')
  for (const w of WORK) expect(w.short.length, w.short).toBeLessThanOrEqual(10)
})

test('27 tools, 41 wires, every count derived from the data', () => {
  expect(TOOLS).toHaveLength(27)
  expect(WIRES).toBe(41)
  expect(TOOLS.reduce((n, t) => n + usedIn(t).length, 0)).toBe(WIRES)
  expect(WORK.reduce((n, w) => n + toolsOf(w.slug).length, 0)).toBe(WIRES)
})

test('no tool is listed without evidence, and no used tool is missing', () => {
  for (const t of TOOLS) expect(usedIn(t).length, t).toBeGreaterThan(0)
  const used = new Set(WORK.flatMap((w) => toolsOf(w.slug)))
  for (const t of used) expect(TOOLS, t).toContain(t)
})

test('every tool has a group and a palette colour — there is no ungrouped state', () => {
  const palette = ['#9AE6B4', '#6AA8FF', '#FFB300', '#FF6F91']
  for (const t of TOOLS) {
    expect(groupOf(t), t).toBeTruthy()
    expect(palette, t).toContain(colourOf(t))
  }
  expect(GROUPS.map((g) => g.group)).toEqual(['Languages', 'Machine Learning', 'Web', 'Platform'])
})

test('GitHub is the only universal, and it is on all seven', () => {
  expect(UNIVERSAL).toEqual(['GitHub'])
  expect(usedIn('GitHub')).toHaveLength(7)
  expect(usedIn('GitHub Actions').map((w) => w.slug)).toEqual(['buzzer', 'autoboat'])
})

test('awkward tool names survive being turned into ids', () => {
  for (const t of TOOLS) expect(toolId(t), t).toMatch(/^[a-z0-9-]+$/)
  expect(new Set(TOOLS.map(toolId)).size).toBe(TOOLS.length)
  expect(toolId('C#')).not.toBe(toolId('C'))
  expect(toolId('RAG / LLMs')).toMatch(/^[a-z0-9-]+$/)
})

test('every tool that should have a mark resolves to a real MARKS key', () => {
  for (const [tool, key] of Object.entries(MARK_KEY)) {
    expect(TOOLS, tool).toContain(tool)
    expect(MARKS_KEYS, `${tool} -> ${key}`).toContain(key)
  }
  expect(MARK_KEY['RAG / LLMs']).toBe('rag')   // the rename must not drop the one mark that worked
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx playwright test tests/tools.spec.ts --project=desktop`
Expected: FAIL — cannot resolve `../src/tools`.

- [ ] **Step 3: Implement `src/tools.ts`** with the signatures in Interfaces

`GROUPS` carries the four groups with their colours and the 27 items from Task 1's `SKILLS` — import `SKILLS` and zip it against the colour table rather than retyping the items, so the two can never disagree. `TOOLS` is `GROUPS.flatMap(items).filter(t => usedIn(t).length)`. `UNIVERSAL` is derived (`usedIn(t).length === WORK.length`), not a literal.

- [ ] **Step 4: Route `techMark` through `MARK_KEY` and add the nine missing marks**

In `src/projects.ts`: `techMark` looks up `MARK_KEY[name] ?? name.toLowerCase()`. Add `MARKS` entries for TensorFlow, Tailwind, Docker, Vercel, Angular, Java, C, C#, GitHub Actions — simple 1.5px-stroke line glyphs in the existing style. `GitHub` needs none (never displayed as a chip). Export `MARKS_KEYS = Object.keys(MARKS)` for the test.

- [ ] **Step 5: Run the test and the typecheck**

Run: `npx playwright test tests/tools.spec.ts --project=desktop && npm run build`
Expected: 12 passed; `tsc --noEmit` clean.

- [ ] **Step 6: Commit**

```bash
git add src/tools.ts src/projects.ts tests/tools.spec.ts
git commit -m "feat: tools.ts owns the canonical vocabulary and the tool/work join"
```

---

## Task 3: Extend the crew for cargo text and recolouring

**Files:**
- Modify: `src/crew.ts` (the `Agent` interface and `createAgents`)
- Modify: `src/styles.css` (`.agent-load`)

**Interfaces:**
- Consumes: nothing.
- Produces: three additions to `Agent`:

```ts
tint(colour: string): void            // recolour pointer and name tag mid-flight
load(text: string | null): void       // carry a text chip (a tool name); null sets it down
at(x: number, y: number, ms?: number): void   // ms sets the transform transition
```

`load` is a text chip, distinct from the existing icon `cargo`: `.agent-load`, mono 8px, 1px `currentColor` border, positioned at `left:-9px; top:-11px`. It must not share a corner with `.agent-talk` — in the prototype the bubble printed over the chip and clipped it.

**Note on how this is tested.** `playwright.config.ts` serves the *built* site
(`npm run build && npm run preview`), so a spec cannot `import('/src/crew.ts')`
in the page — there is no module graph to reach. So this task is proven two
ways: the structural addition is asserted against the already-shipped hero,
which calls `createAgents` on every load, and the `tint` / `load` / `at(ms)`
*behaviour* is proven in Task 7 against the real graph. Do not invent a harness
page for it.

- [ ] **Step 1: Write the failing test** in `tests/skillgraph.spec.ts`

```ts
import { expect, test } from '@playwright/test'

test('every agent is built with a load chip, ready to carry a named tool', async ({ page }) => {
  await page.goto('/')
  const agents = page.locator('#hero .agent')
  await expect(agents.first()).toBeAttached()
  const n = await agents.count()
  expect(n).toBeGreaterThan(0)
  // one load chip per agent, and it must not share .agent-talk's corner —
  // in the prototype the bubble printed over the chip and clipped it.
  await expect(page.locator('#hero .agent .agent-load')).toHaveCount(n)
  const corners = await page.locator('#hero .agent').first().evaluate((el) => {
    const g = (sel: string) => {
      const c = getComputedStyle(el.querySelector(sel) as Element)
      return c.left + '/' + c.top
    }
    return { load: g('.agent-load'), talk: g('.agent-talk') }
  })
  expect(corners.load).not.toBe(corners.talk)
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx playwright test tests/skillgraph.spec.ts --project=desktop`
Expected: FAIL — `a.tint is not a function`.

- [ ] **Step 3: Add `tint`, `load` and the `ms` parameter to `createAgents`**

Append a `<span class="agent-load"></span>` to the agent's `innerHTML`. `at` sets `el.style.transition` only when `ms` is given, so existing callers (`assemble`, `hero.ts`) keep their own transition handling unchanged.

- [ ] **Step 4: Run the test and the full suite**

Run: `npx playwright test tests/skillgraph.spec.ts --project=desktop && npx playwright test`
Expected: the new test passes, and the whole-suite result matches the baseline
recorded before this task started (`progress.md` last recorded 76 passed / 10
skipped / 0 failed; re-measure rather than trusting that number). The hero
calls `createAgents` on every load, so an `innerHTML` change here can regress an
approved band silently.

- [ ] **Step 5: Commit**

```bash
git add src/crew.ts src/styles.css tests/skillgraph.spec.ts
git commit -m "feat: crew agents can be recoloured and carry a named tool"
```

---

## Task 4: Deep-link section 01 by slug

**Files:**
- Modify: `src/explorer.ts` (`mountExplorer`)
- Test: `tests/skillgraph.spec.ts` (append)

**Interfaces:**
- Consumes: `ProjectEntry.slug` (Task 1).
- Produces: the URL contract `#work/<slug>` selects that project in section 01 and scrolls it into view. Work nodes in Task 5 link to it. Also filters `UNIVERSAL` from the displayed chips.

- [ ] **Step 1: Write the failing test**

```ts
test('a project hash selects that project in section 01', async ({ page }) => {
  await page.goto('/#work/maze')
  await expect(page.locator('#ex-title')).toHaveText('Maze Engine')
})

test('switching the hash switches the project without a reload', async ({ page }) => {
  await page.goto('/#work/maze')
  await expect(page.locator('#ex-title')).toHaveText('Maze Engine')
  await page.evaluate(() => { location.hash = '#work/buzzer' })
  await expect(page.locator('#ex-title')).toHaveText('Buzzer')
})

// Review Focus 3
test('an unknown or malformed hash falls back without throwing', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  for (const h of ['#work/bogus', '#work/', '#work', '#work/../x']) {
    await page.goto('/' + h)
    await expect(page.locator('#ex-title')).not.toBeEmpty()
  }
  expect(errors).toEqual([])
})

test('GitHub is on every project but is not shown as a chip', async ({ page }) => {
  await page.goto('/#work/buzzer')
  const chips = await page.locator('#ex-tech li span').allTextContents()
  expect(chips).toContain('Vitest')
  expect(chips).not.toContain('GitHub')
})
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npx playwright test tests/skillgraph.spec.ts --project=desktop -g "hash|chip"`
Expected: FAIL — the hash is ignored; `#ex-title` shows the first project. The GitHub chip renders.

- [ ] **Step 3: Implement hash handling in `mountExplorer`**

Read the slug from `location.hash` at mount, map it to an index via `PROJECT_ENTRIES.findIndex`, and call the existing private `show(i)`; a slug that does not match leaves the default selection. Add a `hashchange` listener doing the same. Note `show` has an `if (i === active) return` guard, so re-entry is already safe. Filter `UNIVERSAL` from the `tech` loop that builds `#ex-tech`.

- [ ] **Step 4: Run the tests and the full suite**

Run: `npx playwright test tests/skillgraph.spec.ts --project=desktop && npx playwright test`
Expected: all pass, including the existing explorer specs.

- [ ] **Step 5: Commit**

```bash
git add src/explorer.ts tests/skillgraph.spec.ts
git commit -m "feat: section 01 is deep-linkable by project slug"
```

---

## Task 5: The HTML layer — labels, links, readout, reflow

**Files:**
- Create: `src/skillgraph.ts` (markup + mount, no wires and no agents yet)
- Modify: `src/sections.ts` (section 04 body and lede)
- Modify: `src/styles.css`
- Test: `tests/skillgraph.spec.ts` (append)

**Interfaces:**
- Consumes: `TOOLS`, `WORK`, `WIRES`, `usedIn`, `toolsOf`, `colourOf`, `toolId` (Task 2).
- Produces:

```ts
export function skillGraphMarkup(): string
export function mountSkillGraph(root: ParentNode): void
export function selectTool(tool: string): void   // used by Task 6/7
export function selectWork(slug: string): void
```

Structure: `#skillgraph` > `.sg-rails` ( `.sg-tools` `<ul>` of 27 rows, `.sg-work` `<ul>` of 7 ) + `.sg-readout` + `.sg-note`. Each tool row is a `<button type="button" id="tool-<toolId>" data-tool-id>` carrying name, derived count and a group-coloured square. Each work node is an `<a href>` from `WorkNode.href` carrying label and kind. Readout is `aria-live="polite"`.

Copy, exactly:
- Section 04 lede: `Twenty-seven tools, each wired to the work that actually used it. Hover one and the crew will show you where it went.`
- `.sg-note`: `This page is built with Vite and TypeScript, and ships no runtime dependencies at all.`

- [ ] **Step 1: Write the failing test**

```ts
test('the graph renders every tool once, with derived counts', async ({ page }) => {
  await page.goto('/#skills')
  await expect(page.locator('#skillgraph .sg-tool')).toHaveCount(27)
  await expect(page.locator('#skillgraph .sg-node')).toHaveCount(7)
  const gh = page.locator('#skillgraph .sg-tool', { hasText: /^GitHub7?$/ }).first()
  await expect(gh.locator('.sg-count')).toHaveText('7')
})

test('work nodes are real links into the other bands', async ({ page }) => {
  await page.goto('/#skills')
  const hrefs = await page.locator('#skillgraph .sg-node').evaluateAll((ns) =>
    ns.map((n) => n.getAttribute('href')))
  expect(hrefs).toEqual(['#work/asl', '#work/buzzer', '#work/florasense',
    '#work/spotify', '#work/autoboat', '#work/maze', '#experience'])
})

test('keyboard selection works and the readout announces it', async ({ page }) => {
  await page.goto('/#skills')
  await page.locator('#tool-python').focus()
  await expect(page.locator('.sg-readout')).toContainText('Python')
  await expect(page.locator('.sg-readout')).toContainText('FloraSense')
  await expect(page.locator('.sg-readout')).toHaveAttribute('aria-live', 'polite')
})

// Review Focus 1
test('awkward tool names are addressable and selectable', async ({ page }) => {
  await page.goto('/#skills')
  for (const id of ['tool-c', 'tool-c-sharp', 'tool-rag-llms', 'tool-next-js']) {
    await expect(page.locator('#' + id)).toHaveCount(1)
  }
  await page.locator('#tool-c-sharp').focus()
  await expect(page.locator('.sg-readout')).toContainText('C#')
  await expect(page.locator('.sg-readout')).toContainText('AutoBoat')
})

// Review Focus 2 — tap, not hover. This is the bug the branch already shipped once.
test('tapping a tool selects it, and tapping a node navigates', async ({ page }) => {
  await page.goto('/#skills')
  await page.locator('#tool-ocaml').tap()
  await expect(page.locator('.sg-readout')).toContainText('Maze')
  await page.locator('#skillgraph .sg-node').nth(5).tap()
  await expect(page).toHaveURL(/#work\/maze$/)
  await expect(page.locator('#ex-title')).toHaveText('Maze Engine')
})

test('below 820px the rails become a stacked list and the wires are gone', async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 900 })
  await page.goto('/#skills')
  await expect(page.locator('#skillgraph .sg-tool')).toHaveCount(27)   // same DOM, rendered once
  await expect(page.locator('#sg-wires')).toHaveCount(0)
  const first = page.locator('#skillgraph .sg-tool').first()
  await expect(first.locator('.sg-where a').first()).toHaveAttribute('href', /#work\//)
})
```

The tap test must run on the `mobile` project; the reflow test sets its own viewport.

- [ ] **Step 2: Run them and watch them fail**

Run: `npx playwright test tests/skillgraph.spec.ts`
Expected: FAIL — `#skillgraph` does not exist; section 04 still renders `#skills-grid`.

- [ ] **Step 3: Implement `skillGraphMarkup()` and `mountSkillGraph()`**

Each tool row also contains a `.sg-where` list of its `usedIn` nodes as links — hidden on desktop (the wires say it) and shown in the stacked layout. This is what makes one DOM serve both viewports.

Selection: one `pointermove` listener on `.sg-rails` using `e.target.closest('.sg-tool, .sg-node')`, plus `focusin` and `click`. **Not `pointerover`** (Global Constraints).

- [ ] **Step 4: Replace section 04's body in `src/sections.ts`**

Swap `skills` / `#skills-grid` for `skillGraphMarkup()`, set the new lede, call `mountSkillGraph(root)` from `mountSections` in place of the `#skills-grid` reveal block, and drop the now-unused `SKILLS` import. Remove `.skills`, `.skill-group`, `.skill-head` and `.skill-group .tags` from `styles.css` (lines ~799–813).

- [ ] **Step 5: Run the full suite and the typecheck**

Run: `npm run build && npx playwright test`
Expected: all pass on both projects.

- [ ] **Step 6: Commit**

```bash
git add src/skillgraph.ts src/sections.ts src/styles.css tests/skillgraph.spec.ts
git commit -m "feat: section 04 becomes a tool/work graph, label layer and reflow"
```

---

## Task 6: The SVG wire layer

**Files:**
- Modify: `src/skillgraph.ts`
- Modify: `src/styles.css`
- Test: `tests/skillgraph.spec.ts` (append)

**Interfaces:**
- Consumes: the mounted HTML layer (Task 5); `isStill`, `onStillChange`, `rectIn` from `src/motion.ts`.
- Produces: `#sg-wires` SVG containing 41 `path.sg-wire[data-tool-id][data-slug]`. `selectTool` / `selectWork` add `.is-lit` to the matching wires.

Geometry is measured from the laid-out HTML layer, not hard-coded: for each wire, start at the tool row's rail square and end at the work node's dot, both via `rectIn(el, host)`. Redraw on `ResizeObserver`. Mount the layer only above 820px and tear it down below.

- [ ] **Step 1: Write the failing test**

```ts
test('one wire per real use, and nothing else', async ({ page }) => {
  await page.goto('/#skills')
  await expect(page.locator('#sg-wires .sg-wire')).toHaveCount(41)
  const pairs = await page.locator('#sg-wires .sg-wire').evaluateAll((ws) =>
    ws.map((w) => `${w.getAttribute('data-tool-id')}->${w.getAttribute('data-slug')}`))
  expect(new Set(pairs).size).toBe(41)
  expect(pairs.filter((p) => p.startsWith('github->'))).toHaveLength(7)
})

test('selecting a tool lights exactly its own wires', async ({ page }) => {
  await page.goto('/#skills')
  await page.locator('#tool-python').focus()
  const lit = await page.locator('#sg-wires .sg-wire.is-lit').evaluateAll((ws) =>
    ws.map((w) => w.getAttribute('data-slug')).sort())
  expect(lit).toEqual(['asl', 'autoboat', 'deeptracer', 'florasense'])
})

test('wires stay in register after a resize', async ({ page }) => {
  await page.goto('/#skills')
  const before = await page.locator('#sg-wires .sg-wire').first().getAttribute('d')
  await page.setViewportSize({ width: 1100, height: 900 })
  await page.waitForFunction((d) =>
    document.querySelector('#sg-wires .sg-wire')?.getAttribute('d') !== d, before)
  const after = await page.locator('#sg-wires .sg-wire').first().getAttribute('d')
  expect(after).not.toBe(before)
})

test('with reduced motion the wires are already drawn', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  await page.goto('/#skills')
  await expect(page.locator('#sg-wires .sg-wire')).toHaveCount(41)
  const offsets = await page.locator('#sg-wires .sg-wire').evaluateAll((ws) =>
    ws.map((w) => getComputedStyle(w).strokeDashoffset))
  expect(offsets.every((o) => o === '0px' || o === 'none')).toBe(true)
  await expect(page.locator('.agent.is-live')).toHaveCount(0)
  await ctx.close()
})
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npx playwright test tests/skillgraph.spec.ts --project=desktop -g "wire|register|reduced"`
Expected: FAIL — `#sg-wires` has 0 children.

- [ ] **Step 3: Build the wire layer**

Draw each wire as a cubic Bézier between the two measured points. On reveal, animate `stroke-dashoffset` from `getTotalLength()` to 0; when `isStill()`, set offset 0 immediately and skip the animation. Register an `onStillChange` handler that does the same for a mid-session switch.

- [ ] **Step 4: Run the suite and the typecheck**

Run: `npm run build && npx playwright test`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/skillgraph.ts src/styles.css tests/skillgraph.spec.ts
git commit -m "feat: draw and light the 41 wires"
```

---

## Task 7: The crew works the graph

**Files:**
- Modify: `src/skillgraph.ts`
- Modify: `src/styles.css` (graph-scoped agent pointer scale)
- Test: `tests/skillgraph.spec.ts` (append)

**Interfaces:**
- Consumes: `createAgents` with `tint` / `load` / `at(x,y,ms)` (Task 3); the wire layer's `path` elements (Task 6).
- Produces: nothing further; this is the last task.

Seven agents, one per work node, so none is reused inside a tour: `Wiring #9AE6B4`, `Trace #6AA8FF`, `Audit #FFB300`, `Check #FF6F91`, `Index #C792EA`, `Patch #7FD1AE`, `Verify #FF3D00`.

Pinned values, all three learned from the prototype:
- **90ms** stagger between agents in one dispatch; all of a tool's agents are dispatched together, never queued.
- Land **58px short** of the node on the x axis — the name tag is ~45px wide and extends right, over the label.
- **No per-arrival speech.** Seven bubbles print over seven project names; the readout already names every destination. Agents `load` the chip, carry it, and `load(null)` on arrival.

The graph's agents need `.sg-stage > .agent > svg { width: 11px; height: 13px }`. **Scope it with the child combinator.** The prototype used a descendant selector for the stage's own SVG (`.gstage svg`), which also matched the pointer SVGs inside `.agent` and rendered the pointers at 840×850 — the defect that reading the code did not reveal and a measured `getBoundingClientRect` did.

- [ ] **Step 1: Write the failing test**

```ts
test('a tool with many wires sends one agent per wire, in parallel', async ({ page }) => {
  await page.goto('/#skills')
  await page.locator('#tool-github').focus()
  await page.waitForTimeout(500)
  expect(await page.locator('#skillgraph .agent.is-live').count()).toBe(7)
})

test('every agent announces the node it is actually at', async ({ page }) => {
  await page.goto('/#skills')
  await page.locator('#tool-github').focus()
  await page.waitForTimeout(900)
  const tags = await page.locator('#skillgraph .agent.is-live .agent-tag').allTextContents()
  expect(new Set(tags).size).toBe(tags.length)   // no agent reused, so no mislabelling
})

test('the pointer is drawn at label scale, not hero scale', async ({ page }) => {
  await page.goto('/#skills')
  await page.locator('#tool-python').focus()
  await page.waitForTimeout(300)
  const box = await page.locator('#skillgraph .agent.is-live > svg').first().boundingBox()
  expect(box!.width).toBeLessThan(14)
  expect(box!.height).toBeLessThan(16)
})

// Review Focus 2 — the labels are the content; the tour is decoration.
test('work labels stay readable while the crew is mid-tour', async ({ page }) => {
  await page.goto('/#skills')
  await page.locator('#tool-github').focus()
  await page.waitForTimeout(600)
  const nodes = page.locator('#skillgraph .sg-node')
  for (let i = 0; i < 7; i++) {
    const label = nodes.nth(i).locator('.sg-node-label')
    const lb = (await label.boundingBox())!
    const tags = await page.locator('#skillgraph .agent.is-live .agent-tag').all()
    for (const t of tags) {
      const tb = await t.boundingBox()
      if (!tb) continue
      const overlaps = tb.x < lb.x + lb.width && tb.x + tb.width > lb.x
        && tb.y < lb.y + lb.height && tb.y + tb.height > lb.y
      expect(overlaps, `agent tag covers node ${i}`).toBe(false)
    }
  }
})

// Review Focus 4
test('crossing the breakpoint mid-tour leaves nothing orphaned', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/#skills')
  await page.locator('#tool-github').focus()
  await page.setViewportSize({ width: 500, height: 900 })
  await page.waitForTimeout(400)
  await expect(page.locator('#skillgraph .agent.is-live')).toHaveCount(0)
  await expect(page.locator('#sg-wires')).toHaveCount(0)
  await page.locator('#tool-ocaml').tap()
  await expect(page.locator('.sg-readout')).toContainText('Maze')
  expect(errors).toEqual([])
})

// Review Focus 5
test('switching on reduced motion mid-tour stops the crew', async ({ page }) => {
  await page.goto('/#skills')
  await page.locator('#tool-github').focus()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForTimeout(400)
  await expect(page.locator('#skillgraph .agent.is-live')).toHaveCount(0)
  await expect(page.locator('#sg-wires .sg-wire')).toHaveCount(41)
})
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npx playwright test tests/skillgraph.spec.ts --project=desktop -g "agent|pointer|readable|breakpoint|reduced motion mid"`
Expected: FAIL — no agents are created in the graph.

- [ ] **Step 3: Implement the two tours and the reveal**

On first visibility, the crew lays the wires (reuse the Task 6 draw, driven by an agent flying the path via `getPointAtLength`). `selectTool` dispatches one agent per wire; `selectWork` runs the reverse, stacking landing offsets by `(k % 7) * 20` on x and `floor(k / 7) * 17` on y so stacked tags clear the title. Cancel every pending timer when the selection changes, when the breakpoint is crossed, and on `onStillChange`.

- [ ] **Step 4: Run the full suite and the typecheck**

Run: `npm run build && npx playwright test`
Expected: all pass on both projects.

- [ ] **Step 5: Commit**

```bash
git add src/skillgraph.ts src/styles.css tests/skillgraph.spec.ts
git commit -m "feat: the crew lays the wires and works the graph in both directions"
```

- [ ] **Step 6: Update `progress.md`**

Add the section 04 rebuild to the commit table and the facts it corrected (21 skills → 27 tools, 41 wires, Vite pulled, dead `showcase.ts` retired). Commit as `docs: record the section 04 rebuild`.

---

## Self-review

**Spec coverage.** Intent → Tasks 5–7. Goals 1–5 → Task 2 (derived counts, no unevidenced row), Tasks 5–7 (bidirectional), Task 4 + Task 5 (cross-link), Task 7 (the crew), Task 1 + Task 2 (gaps in both directions). Non-goals carry no tasks by definition. Constraints → Global Constraints, which every task inherits. The approaches table is history and needs no task. Mobile → Task 5. Data changes → Tasks 1 and 2. Copy → Task 5. Dead code → Task 1.

**Type consistency.** `slug` is the join key in Tasks 1, 2, 4, 5, 6. `toolId` is the DOM-safe form used in Tasks 2, 5, 6, 7 and never conflated with the display name. `WorkNode` is defined once in Task 2 and consumed unchanged. `selectTool` / `selectWork` keep their Task 5 signatures in Tasks 6 and 7.

**Proportion.** Seven tasks against a ~380-line spec, each ending in something testable on its own. The code blocks are tests and signatures; no function body is transcribed.

**Review Focus coverage.** 1 → Task 2 and Task 5. 2 → Task 5 (tap) and Task 7 (legibility mid-tour). 3 → Task 4. 4 → Task 7. 5 → Task 6 (static) and Task 7 (mid-tour switch). All five have a named test.

**Two gaps found and closed while reviewing.**

1. Task 3's first draft tested `createAgents` by `import('/src/crew.ts')` inside
   the page. That cannot work: Playwright serves the built bundle, not the
   source tree, so the test would have failed for a reason unrelated to the
   code and sent the implementer hunting. Rewritten to assert the structural
   addition against the hero (which creates agents on every load) and to prove
   the behaviour in Task 7, where a real graph exists.
2. Task 3's full-suite run is not optional, for the same reason: `createAgents`
   is shared with the approved hero, so the step re-measures the whole suite
   against a freshly taken baseline rather than only running the new test.
