# Experience / Education Split Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the single Experience timeline with a two-role chart whose dates are self-describing, plus a separate Education section carrying the degree, minors and all 29 courses.

**Architecture:** One shared axis module owns the 2022–2029 scale and all date maths, so the bars, the gridlines, the today-marker and any future consumer agree by construction. `experience.ts` renders the chart; a new `education.ts` renders the degree and course grid. Both are plain template-string modules mounted by `sections.ts`, matching every other section in this codebase. The mobile chart rotates to vertical via CSS only — same DOM, same inline percentages, read against a different axis.

**Tech Stack:** Vite 6, TypeScript 5.7 (strict, `noUnusedLocals`, `noUncheckedIndexedAccess`), zero runtime dependencies, Playwright 1.49.

**Spec:** `docs/superpowers/specs/2026-12-01-experience-education-split-design.md`

## Global Constraints

- **Zero runtime dependencies.** No chart or date library. Not negotiable — it is the defining property of the v3 rebuild.
- Colours only from the existing tokens: `--bg #0A0A0A`, `--fg #FAFAFA`, `--muted #737373`, `--faint #8A8A8A`, `--accent #FF3D00`, `--line #262626`, `--line-lit #3D3D3D`, `--surface #101010`. Zero border-radius. No shadows.
- Third person, British spelling (`analyse`, `organisation`, `defence`).
- Touch targets ≥ 44 px, including in an expanded row.
- No sideways scroll at any viewport. An existing spec asserts this.
- `prefers-reduced-motion: reduce` → everything visible, no transitions.
- Axis constants are fixed: `AXIS_FROM = 2022`, `AXIS_TO = 2029`.
- **Invent nothing.** Courses supplied without a title render as code only. No club or school team name for the soccer entry.

## Review Focus

Five things the spec implies that no obvious task would otherwise test:

1. **`duration()` across a year boundary** — Jan 2022 → Dec 2026 must read "4 yrs 11 mos", not "5 yrs". Covered in Task 1.
2. **An open-ended span when the clock passes its end** — `NOW` is derived at render; a bar must never compute a negative width. Covered in Task 1.
3. **Mobile vertical chart must not introduce sideways scroll** — the thing most likely to break the existing assertion. Covered in Task 6.
4. **Expanded row touch targets** — a row that opens must not push its own hit area below 44 px. Covered in Task 4.
5. **Every supplied course appears exactly once** — a copy/paste grid is where a course silently goes missing or doubles. Covered in Task 5.

---

### Task 1: The axis module

**Files:**
- Create: `src/axis.ts`
- Test: `tests/axis.spec.ts`

**Interfaces:**
- Produces: `AXIS_FROM: 2022`, `AXIS_TO: 2029`, `YEARS: number[]`, `now(): string`, `toYear(ym: string): number`, `pct(ym: string): number`, `label(ym: string): string`, `duration(from: string, to: string | null): string`, `span(from: string, to: string | null): { left: number; width: number; open: boolean }`.
- All `ym` values are `'YYYY-MM'`. `pct` returns 0–100.

- [ ] **Step 1: Write the failing tests**

```ts
import { expect, test } from '@playwright/test'
import { duration, label, pct, span, toYear, YEARS } from '../src/axis'

test('pct places a month on the 2022–2029 scale', () => {
  expect(pct('2022-01')).toBeCloseTo(0, 3)
  expect(pct('2029-01')).toBeCloseTo(100, 3)
  expect(pct('2024-10')).toBeCloseTo(((2024 + 9 / 12) - 2022) / 7 * 100, 3)
})

test('duration counts whole months, not rounded years', () => {
  expect(duration('2022-01', '2026-12')).toBe('4 yrs 11 mos')
  expect(duration('2024-10', '2026-12')).toBe('2 yrs 2 mos')
  expect(duration('2024-08', '2028-05')).toBe('3 yrs 9 mos')
  expect(duration('2026-11', '2026-12')).toBe('1 mo')
  expect(duration('2025-01', '2026-01')).toBe('1 yr')
})

test('a span never has negative width, even past its own end', () => {
  const s = span('2030-01', '2029-01')
  expect(s.width).toBeGreaterThan(0)
  expect(duration('2030-01', '2029-01')).toBe('1 mo')
})

test('an open span is flagged and ends at today', () => {
  expect(span('2022-01', null).open).toBe(true)
  expect(span('2024-08', '2028-05').open).toBe(false)
})

test('YEARS covers the scale', () => {
  expect(YEARS[0]).toBe(2022)
  expect(YEARS).toHaveLength(7)
})

test('label is a readable month', () => {
  expect(label('2024-10')).toBe('Oct 2024')
})

test('toYear is fractional by month', () => {
  expect(toYear('2024-07')).toBeCloseTo(2024.5, 3)
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx playwright test tests/axis.spec.ts --reporter=line`
Expected: FAIL — cannot resolve `../src/axis`

- [ ] **Step 3: Implement `src/axis.ts`**

`now()` returns the current month as `'YYYY-MM'`. `span()` clamps width to a `MIN_WIDTH` of 1 so a reversed or zero-length range still renders. `duration()` returns `'1 mo'` for any non-positive month count. Pure functions only — no DOM.

- [ ] **Step 4: Run to verify it passes**

Run: `npx playwright test tests/axis.spec.ts --reporter=line`
Expected: PASS, 7 tests

- [ ] **Step 5: Commit**

```bash
git add src/axis.ts tests/axis.spec.ts
git commit -m "feat: one shared axis for the experience chart"
```

---

### Task 2: Content data

**Files:**
- Create: `src/career.ts`
- Modify: `src/data.ts` (delete `Role` and `ROSTER`; keep `AWARDS`, `ME`, `SKILLS`, `PROJECTS`)
- Test: `tests/career.spec.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `interface Span { id, org, role, lede, body: string[], result?: string, from, to: string | null }`; `ROLES: Span[]` (two entries: `autoboat`, `deeptracer`); `EDUCATION: { degree, school, from, to, minors: string[], body: string[] }`; `interface Term { term: string; courses: { code?: string; name?: string }[] }`; `TERMS: Term[]` (5 entries); `LEADERSHIP: { org: string; role: string }[]` (3 entries).

Copy all prose verbatim from the spec's Content section and from `proto/content.ts`, which already holds the agreed third-person text. `ROLES[0]` is AutoBoat (`from: '2024-10'`, `to: null`, `result: '5th globally · 1st among U.S. teams — RoboBoat 2026'`); `ROLES[1]` is DeepTracer (`from: '2022-01'`, `to: null`). `EDUCATION` is `from: '2024-08'`, `to: '2028-05'`, degree `'B.A. Computer Science'`.

- [ ] **Step 1: Write the failing test**

```ts
import { expect, test } from '@playwright/test'
import { EDUCATION, LEADERSHIP, ROLES, TERMS } from '../src/career'

test('the chart carries exactly the two engineering roles, both open', () => {
  expect(ROLES.map((r) => r.id)).toEqual(['autoboat', 'deeptracer'])
  expect(ROLES.every((r) => r.to === null)).toBe(true)
})

test('the degree is a B.A. with both minors', () => {
  expect(EDUCATION.degree).toBe('B.A. Computer Science')
  expect(EDUCATION.minors).toHaveLength(2)
  expect(EDUCATION.minors.join(' ')).toContain('Artificial Intelligence')
  expect(EDUCATION.minors.join(' ')).toContain('Applied Economics')
})

test('the RoboBoat placement rides on AutoBoat, not the awards strip', () => {
  expect(ROLES[0]!.result).toContain('RoboBoat 2026')
})

test('five terms, 29 courses, no invented titles', () => {
  expect(TERMS).toHaveLength(5)
  expect(TERMS.flatMap((t) => t.courses)).toHaveLength(29)
  // every course has at least a code or a name, and the untitled ones stay untitled
  for (const c of TERMS.flatMap((t) => t.courses)) expect(c.code ?? c.name).toBeTruthy()
  const untitled = ['ASIAN 2211', 'INFO 1260', 'PE 1300', 'MUSIC 1101', 'NS 2470', 'ASIAN 4377', 'ASTRO 2201', 'INFO 4505']
  for (const code of untitled) {
    const c = TERMS.flatMap((t) => t.courses).find((x) => x.code === code)
    expect(c, code).toBeTruthy()
    expect(c!.name ?? '').toBe('')
  }
})

test('leadership includes the nine seasons in goal', () => {
  expect(LEADERSHIP).toHaveLength(3)
  expect(JSON.stringify(LEADERSHIP)).toMatch(/Goalkeeper/)
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx playwright test tests/career.spec.ts --reporter=line`
Expected: FAIL — cannot resolve `../src/career`

- [ ] **Step 3: Implement `src/career.ts` and strip `ROSTER` from `src/data.ts`**

- [ ] **Step 4: Run to verify it passes, and that nothing still imports `ROSTER`**

Run: `npx playwright test tests/career.spec.ts --reporter=line && npx tsc --noEmit && ! grep -rn "ROSTER" src/`
Expected: PASS, 5 tests; `tsc` clean; grep finds nothing

- [ ] **Step 5: Commit**

```bash
git add src/career.ts src/data.ts tests/career.spec.ts
git commit -m "feat: career content, third person, with the corrected degree and minors"
```

---

### Task 3: The chart — markup and desktop styling

**Files:**
- Rewrite: `src/experience.ts`
- Modify: `src/styles.css` (replace the `.timeline` / `.tl-*` block, currently lines 529–598)

**Interfaces:**
- Consumes: `src/axis.ts` (`YEARS`, `pct`, `label`, `duration`, `span`, `now`), `src/career.ts` (`ROLES`).
- Produces: `experienceMarkup(): string`, `mountExperience(root: ParentNode): void`.

Markup contract — later tasks and tests depend on these exact hooks:

```
.chart > .chart-axis > .axis-year[style="left:%"]
        > .chart-plot > .chart-grid > .grid-line[style="left:%"], .grid-today[style="left:%"]
                      > ol.rows > li.row[data-i] > .row-head  (.row-org,.row-role,.row-dur)
                                                 > .track > .bar[.is-open] > b, b
                                                 > .row-detail > div > .detail-inner
        > .chart-foot
```

Port the proven CSS from `proto/proto.css` and `proto/c.css`: full-height gridlines, dates inside the bar, the `TODAY` marker, translucent row hover, `grid-template-rows: 0fr → 1fr` expansion.

- [ ] **Step 1: Write the failing test**

```ts
test('the chart says when, without the header', async ({ page }) => {
  await page.goto('/')
  await page.locator('#experience').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1200)
  const m = await page.evaluate(() => {
    const plot = document.querySelector('.chart-plot') as HTMLElement
    const rows = [...document.querySelectorAll('.row')]
    const gl = [...document.querySelectorAll('.grid-line')] as HTMLElement[]
    const plotH = plot.getBoundingClientRect().height
    return {
      rows: rows.length,
      // every bar carries its own start and end date
      barText: rows.map((r) => [...r.querySelectorAll('.bar b')].map((b) => b.textContent)),
      // gridlines span the whole plot, not just the header
      gridFull: gl.every((g) => g.getBoundingClientRect().height >= plotH - 2),
      today: !!document.querySelector('.grid-today'),
      open: [...document.querySelectorAll('.bar')].map((b) => b.classList.contains('is-open')),
    }
  })
  expect(m.rows).toBe(2)
  expect(m.gridFull).toBe(true)
  expect(m.today).toBe(true)
  expect(m.open).toEqual([true, true])
  expect(m.barText[0]).toEqual(['Oct 2024', 'Present'])
  expect(m.barText[1]).toEqual(['Jan 2022', 'Present'])
})

test('the two roles genuinely overlap on the axis', async ({ page }) => {
  await page.goto('/')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.locator('#experience').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1200)
  const bars = await page.evaluate(() =>
    [...document.querySelectorAll('.row')].map((r) => {
      const b = (r.querySelector('.bar') as HTMLElement).getBoundingClientRect()
      const t = (r.querySelector('.track') as HTMLElement).getBoundingClientRect()
      return { left: b.left - t.left, right: b.right - t.left }
    }))
  const [auto, deep] = bars
  expect(deep!.left).toBeLessThan(auto!.left)
  expect(deep!.right).toBeGreaterThan(auto!.left)
})
```

Put both in a new `test.describe('the experience chart')` in `tests/portfolio.spec.ts`, and **scope the describe to desktop** — `test.skip(({ viewport }) => (viewport?.width ?? 0) < 900, 'desktop layout')`. Task 6 adds the mobile counterpart.

- [ ] **Step 2: Run to verify it fails**

Run: `npx playwright test --project=desktop -g "experience chart" --reporter=line`
Expected: FAIL — 3 rows, gridlines shorter than the plot

- [ ] **Step 3: Implement `experienceMarkup()` and the CSS**

`mountExperience` only wires the reveal for now: `onFirstVisible(chart, () => revealStagger(rows, 110), 0.2)`. Selection comes in Task 4.

- [ ] **Step 4: Run to verify it passes**

Run: `npx playwright test --project=desktop -g "experience chart" --reporter=line`
Expected: PASS, 2 tests

- [ ] **Step 5: Commit**

```bash
git add src/experience.ts src/styles.css tests/portfolio.spec.ts
git commit -m "feat: self-describing dates on the experience chart"
```

---

### Task 4: Hover-to-expand

**Files:**
- Modify: `src/experience.ts` (`mountExperience`)
- Modify: `src/styles.css` (`.row-detail`, `.detail-inner`, `.row.is-on`)

**Interfaces:**
- Consumes: Task 3's markup hooks and `isStill()` from `src/motion.ts`.
- Produces: no new exports. Rows carry `tabindex="0"`, `role="button"`, `aria-expanded`.

Selection is sticky, exactly as `src/hero.ts:106` does it: `pointerenter` and `focus` select; `click` and Enter/Space toggle; re-selecting the active row is a no-op.

- [ ] **Step 1: Write the failing test**

```ts
test('a role opens on hover and stays open, and the keyboard works', async ({ page }) => {
  await page.goto('/')
  await page.locator('#experience').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1000)
  const rows = page.locator('.row')
  await expect(rows.first()).toHaveAttribute('aria-expanded', 'false')
  await rows.first().hover()
  await page.waitForTimeout(700)
  await expect(rows.first()).toHaveAttribute('aria-expanded', 'true')
  await expect(rows.first().locator('.detail-inner')).toBeVisible()
  // sticky: moving within the same row does not collapse it
  await rows.first().locator('.row-head').hover()
  await page.waitForTimeout(300)
  await expect(rows.first()).toHaveAttribute('aria-expanded', 'true')
  // the other row takes over, and only one is ever open
  await rows.nth(1).hover()
  await page.waitForTimeout(700)
  await expect(rows.first()).toHaveAttribute('aria-expanded', 'false')
  expect(await page.locator('.row[aria-expanded="true"]').count()).toBe(1)
  // keyboard
  await rows.first().focus()
  await page.waitForTimeout(500)
  await expect(rows.first()).toHaveAttribute('aria-expanded', 'true')
})

test('an expanded row keeps 44px touch targets', async ({ page }) => {
  await page.goto('/')
  await page.locator('#experience').scrollIntoViewIfNeeded()
  await page.locator('.row').first().hover()
  await page.waitForTimeout(800)
  const heights = await page.evaluate(() =>
    [...document.querySelectorAll('.row')].map((r) => r.getBoundingClientRect().height))
  for (const h of heights) expect(h).toBeGreaterThanOrEqual(44)
})

test('the result rides on the AutoBoat row', async ({ page }) => {
  await page.goto('/')
  await page.locator('#experience').scrollIntoViewIfNeeded()
  await page.locator('.row').first().hover()
  await page.waitForTimeout(800)
  await expect(page.locator('.row').first().locator('.row-result')).toContainText('RoboBoat 2026')
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx playwright test -g "opens on hover|touch targets|rides on the AutoBoat" --reporter=line`
Expected: FAIL — no `aria-expanded` attribute

- [ ] **Step 3: Implement the sticky selection**

- [ ] **Step 4: Run to verify it passes**

Run: `npx playwright test -g "opens on hover|touch targets|rides on the AutoBoat" --reporter=line`
Expected: PASS, 3 tests across both projects

- [ ] **Step 5: Commit**

```bash
git add src/experience.ts src/styles.css tests/portfolio.spec.ts
git commit -m "feat: hover a role to open it, the way the hero collage opens"
```

---

### Task 5: The Education section

**Files:**
- Create: `src/education.ts`
- Modify: `src/sections.ts` (new section 03; renumber Skills to 04, Contact to 05)
- Modify: `index.html:28` (add `<a href="#education">Education</a>` between Experience and Skills)
- Modify: `src/styles.css` (`.edu`, `.edu-top`, `.minors`, `.terms`, `.term`, `.panel`)

**Interfaces:**
- Consumes: `src/career.ts` (`EDUCATION`, `TERMS`, `LEADERSHIP`), `src/data.ts` (`AWARDS`), `src/axis.ts` (`label`, `duration`).
- Produces: `educationMarkup(): string`, `mountEducation(root: ParentNode): void`.

Port the layout from `proto/c.ts` and `proto/c.css`. Leadership and Awards become two `.panel` blocks below the course grid. `mountEducation` wires `onFirstVisible(terms, () => revealStagger(termEls, 70), 0.15)`.

- [ ] **Step 1: Write the failing test**

```ts
test('education carries the degree, both minors and every course exactly once', async ({ page }) => {
  await page.goto('/')
  await page.locator('#education').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1200)
  const m = await page.evaluate(() => ({
    degree: document.querySelector('#education .edu-degree')?.textContent?.trim(),
    minors: [...document.querySelectorAll('#education .minors li')].map((l) => l.textContent?.trim()),
    terms: [...document.querySelectorAll('#education .term h4')].map((h) => h.textContent?.trim()),
    codes: [...document.querySelectorAll('#education .term code')].map((c) => c.textContent?.trim()),
    courses: document.querySelectorAll('#education .term li').length,
    leadership: document.querySelectorAll('#education .panel li').length,
  }))
  expect(m.degree).toBe('B.A. Computer Science')
  expect(m.minors.join(' ')).toContain('Artificial Intelligence')
  expect(m.minors.join(' ')).toContain('Applied Economics')
  expect(m.terms).toEqual(['Fall 2024', 'Spring 2025', 'Fall 2025', 'Spring 2026', 'Fall 2026'])
  expect(m.courses).toBe(29)
  expect(new Set(m.codes).size).toBe(m.codes.length)   // no course listed twice
  expect(m.codes).toContain('CS 4820')
  expect(m.codes).toContain('CS 2110')
})

test('the nav reaches education and the sections renumber', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('header nav a[href="#education"]')).toHaveCount(1)
  const idx = await page.evaluate(() =>
    [...document.querySelectorAll('.band-index b')].map((b) => b.textContent))
  expect(idx).toEqual(['01', '02', '03', '04', '05'])
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx playwright test -g "education carries|nav reaches education" --reporter=line`
Expected: FAIL — `#education` does not exist

- [ ] **Step 3: Implement `src/education.ts`, wire it into `sections.ts`, add the nav link**

- [ ] **Step 4: Run to verify it passes**

Run: `npx playwright test -g "education carries|nav reaches education" --reporter=line`
Expected: PASS, 2 tests across both projects

- [ ] **Step 5: Commit**

```bash
git add src/education.ts src/sections.ts src/styles.css index.html tests/portfolio.spec.ts
git commit -m "feat: education as its own section, with every course"
```

---

### Task 6: The vertical mobile chart

**Files:**
- Modify: `src/styles.css` (a `@media (max-width: 820px)` block for `.chart`)

**Interfaces:**
- Consumes: Task 3's markup. **No DOM or JS changes** — the same inline `left`/`width` percentages are re-read as `top`/`height` by swapping which axis the CSS maps them to.

Below 820 px: `.chart-plot` becomes a horizontal flex of two columns; `.rows` lays out side by side; each `.track` is a tall column; `.bar` switches to `top: <left>%; height: <width>%; left: 0; right: 0` via `writing-mode`-free positioning. Year labels move to a left-hand rail; `.grid-line` becomes horizontal (`left: 0; right: 0; height: 1px`) and `.grid-today` likewise. Per the spec, decide from how it reads at 393 px whether the dates stay inside the bar or move to the column head.

The inline styles set `left` and `width`, which cannot be remapped by CSS alone — so `experienceMarkup()` must **also** emit the same two numbers as custom properties on the bar: `style="left:L%;width:W%;--at:L%;--len:W%"`. The mobile block then uses `top: var(--at); height: var(--len)`.

- [ ] **Step 1: Write the failing test**

```ts
test.describe('the chart on a phone', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 900, 'mobile layout')

  test('rotates to vertical and keeps the spans proportional', async ({ page }) => {
    await page.goto('/')
    await page.locator('#experience').scrollIntoViewIfNeeded()
    await page.waitForTimeout(1200)
    const bars = await page.evaluate(() =>
      [...document.querySelectorAll('.row')].map((r) => {
        const b = (r.querySelector('.bar') as HTMLElement).getBoundingClientRect()
        return { top: Math.round(b.top), height: Math.round(b.height), width: Math.round(b.width) }
      }))
    const [auto, deep] = bars
    // vertical: taller than wide
    expect(deep!.height).toBeGreaterThan(deep!.width)
    // DeepTracer started earlier, so it begins higher and is longer
    expect(deep!.top).toBeLessThan(auto!.top)
    expect(deep!.height).toBeGreaterThan(auto!.height)
  })

  test('nothing scrolls sideways', async ({ page }) => {
    await page.goto('/')
    await page.locator('#education').scrollIntoViewIfNeeded()
    await page.waitForTimeout(1000)
    expect(await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  })
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx playwright test --project=mobile -g "chart on a phone" --reporter=line`
Expected: FAIL — bars are wider than tall

- [ ] **Step 3: Add `--at` / `--len` to the bar in `experience.ts`, then write the mobile block**

- [ ] **Step 4: Run to verify it passes, on both projects**

Run: `npx playwright test -g "chart on a phone|experience chart" --reporter=line`
Expected: PASS — mobile vertical, desktop horizontal, neither broken

- [ ] **Step 5: Commit**

```bash
git add src/experience.ts src/styles.css tests/portfolio.spec.ts
git commit -m "feat: the chart rotates on phones instead of flattening"
```

---

### Task 7: Reduced motion, full suite, and cleanup

**Files:**
- Modify: `src/styles.css` (extend the existing `prefers-reduced-motion` block at line ~678)
- Modify: `tests/portfolio.spec.ts` (update the stale `.tl-row` reveal count)
- Delete: `site/proto/` and its `.gitignore` entry

**Interfaces:**
- Consumes: everything above.

The existing reduced-motion rule names `.tl-row`, which no longer exists. It must name `.row` and `.term`, and an expanded row's detail must be visible without hover.

- [ ] **Step 1: Write the failing test**

```ts
test('reduced-motion visitors get the whole section, no hovering required', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.goto('/')
  await page.locator('#education').scrollIntoViewIfNeeded()
  await page.waitForTimeout(800)
  const m = await page.evaluate(() => ({
    rows: [...document.querySelectorAll('.row')].filter((r) => getComputedStyle(r).opacity === '1').length,
    terms: [...document.querySelectorAll('.term')].filter((t) => getComputedStyle(t).opacity === '1').length,
    detail: [...document.querySelectorAll('.detail-inner')].some((d) => d.getBoundingClientRect().height > 0),
  }))
  expect(m.rows).toBe(2)
  expect(m.terms).toBe(5)
  expect(m.detail).toBe(true)
  await ctx.close()
})
```

Also update the existing content spec: `roles: document.querySelectorAll('.tl-row.is-in').length` becomes `.row.is-in`, and the expected count becomes **2**.

- [ ] **Step 2: Run to verify it fails**

Run: `npx playwright test -g "reduced-motion visitors get the whole section" --reporter=line`
Expected: FAIL — rows at opacity 0

- [ ] **Step 3: Extend the reduced-motion block; delete the spike**

```bash
rm -rf proto && sed -i '/^proto$/d' .gitignore
```

- [ ] **Step 4: Run the whole suite and the production build**

Run: `npx tsc --noEmit && npx playwright test --reporter=line && npm run build`
Expected: `tsc` clean; **all** specs pass on both projects, zero failures; build succeeds. JS stays under 30 KB gzipped.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: calm mode for the new sections, and drop the prototypes"
```

---

## Self-review notes

- **Spec coverage:** intent → Tasks 3/4; date legibility → Task 3; hover → Task 4; mobile vertical → Task 6; content corrections → Task 2; coursework → Task 5; nav + renumber → Task 5; leadership incl. soccer → Tasks 2 and 5; testing section → every task; `ROSTER` deletion → Task 2.
- **Deliberately left open** (spec says builder decides): 820–1040 px behaviour, where the mobile bar labels sit, course-grid column counts at intermediate widths. Task 6 names the first two as judgement calls.
- **The one structural risk:** inline `left`/`width` cannot be remapped to `top`/`height` by CSS alone. Task 6 solves it with duplicate custom properties rather than a JS branch, which keeps the DOM identical in both orientations. If that proves awkward in practice, the fallback is a `ResizeObserver`-free media-query listener that rewrites the inline style — but try the CSS route first.
