# Section 05 Contact Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace section 05's three link cards with a portrait card the crew assembles, leading with one obvious way to email him.

**Architecture:** A new `src/contact.ts` owns the markup and mount, in the shape every other band already uses (`xMarkup()` + `mountX()`). Every fact it prints comes from `ME` in `data.ts`, so nothing is hard-coded in template strings. The reveal is the existing `assemble()` from `crew.ts` pointed at seven targets — no new motion code.

**Tech Stack:** Vite 6, TypeScript 5.7, zero runtime dependencies. Playwright 1.49.

**Spec:** `docs/superpowers/specs/2026-12-01-contact-card-design.md`

## Global Constraints

- **Zero runtime dependencies.** `dependencies` stays absent from `package.json`.
- Tokens unchanged: `--bg #0A0A0A`, `--fg #FAFAFA`, `--muted #737373`, `--faint #8A8A8A`, `--accent #FF3D00`, `--line #262626`, `--line-lit #3D3D3D`, `--surface #101010`. Zero border-radius, no shadows. Vermillion for interaction only.
- British spelling, third person.
- **Nothing on the card may be a fact he did not state.** Every value traces to `ME` or `career.ts`.
- **"Replies within" is cut** — he never said it.
- **The résumé button renders only when `ME.resume` is set.** It is set, to
  `/kaustav-mitra-resume.pdf`, and that file ships in `public/`. Clearing the field must
  remove the button and change nothing else.
- **The email is in the DOM and clickable from the first frame.** The crew animates the reveal of present content, never gates it.
- `prefers-reduced-motion`: the card renders assembled, zero agents. `assemble()` already does this via `isStill()`.
- Touch targets ≥44px — the branch already tests this on the mobile project.

## Review Focus

Five failure modes the spec implies that no happy path exercises.

1. **The Clipboard API is unavailable or denied** — it needs a secure context, and `localhost`/`https` is not guaranteed wherever this is hosted. Expected: the button never throws, and falls back to selecting the address so the visitor can copy it themselves. — Task 3.
2. **The portrait 404s or is slow** — expected: the card keeps its shape rather than collapsing, and a screen reader still gets a name. — Task 2.
3. **Reduced motion switched on mid-assembly** — expected: no agent left on screen, card complete. — Task 4.
4. **Tap on a touch viewport** — the copy button and the CTA row must work by tap, not hover, and stay ≥44px. This branch has already shipped a touch bug once. — Task 3 and Task 2.
5. **The résumé button points at a file that is not there** — a 404 on the one artefact a recruiter downloads is worse than no button. Expected: the href matches `ME.resume`, that path exists in `public/`, and the built site serves it. — Task 1 (on disk) and Task 2 (in the DOM, and served).

---

## File Structure

| File | Responsibility |
|---|---|
| `src/contact.ts` | **new.** `contactMarkup()` and `mountContact()` — the card's markup, the copy button, and the crew hand-off. |
| `src/data.ts` | `ME` gains the facts the card prints. |
| `src/sections.ts` | Section 05's body becomes `contactMarkup()`; `mountContact()` joins `mountSections`. |
| `src/styles.css` | Card styles; the old `.contact-grid` / `.contact-card` rules go. |
| `public/kaustav.jpg` | **new.** The graded portrait, 720×1080. |
| `public/kaustav-mitra-resume.pdf` | **new.** The one-page résumé he supplied, copied verbatim. |
| `tests/contact.spec.ts` | **new.** Content integrity, the copy button, reduced motion, touch. |

---

## Task 1: The portrait, the résumé and the facts

**Files:**
- Create: `public/kaustav.jpg`
- Create: `public/kaustav-mitra-resume.pdf`
- Modify: `src/data.ts` (`ME`)
- Test: `tests/contact.spec.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:

```ts
export const ME = {
  /* …existing name, role, eyebrow, headline, email, github, linkedin, location… */
  portrait: '/kaustav.jpg',
  status: { open: true, from: 'Summer 2027' },
  seeking: ['Machine learning', 'Perception', 'Applied research', 'Full-stack'],
  timezone: 'America/New_York',
  graduating: 'May 2028',
  resume: '/kaustav-mitra-resume.pdf' as string | undefined,
} as const
```

The explicit `string | undefined` annotation is what lets Task 2 type a conditional
render; without it `as const` narrows `resume` to its literal and the `undefined` branch
becomes unreachable code that `tsc` flags.

- [ ] **Step 1: Write the failing test** in `tests/contact.spec.ts`

```ts
import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { ME } from '../src/data'

test('the card has a portrait on disk and the facts it prints', () => {
  expect(ME.portrait).toBe('/kaustav.jpg')
  expect(existsSync('public' + ME.portrait)).toBe(true)
  expect(ME.status).toEqual({ open: true, from: 'Summer 2027' })
  expect(ME.timezone).toBe('America/New_York')
  expect(ME.graduating).toBe('May 2028')
  expect(ME.seeking).toEqual(['Machine learning', 'Perception', 'Applied research', 'Full-stack'])
})

// Review Focus 5
test('the résumé it links to is a PDF that exists', () => {
  expect(ME.resume).toBe('/kaustav-mitra-resume.pdf')
  expect(existsSync('public' + ME.resume)).toBe(true)
  expect(readFileSync('public' + ME.resume).subarray(0, 5).toString()).toBe('%PDF-')
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx playwright test tests/contact.spec.ts --project=desktop`
Expected: FAIL — `ME.portrait` is undefined.

- [ ] **Step 3: Generate `public/kaustav.jpg`**

From `../Face Images/USE THIS ONE.jpg` (4896×3672), crop `(1951, 288, 3384, 2438)` — 2:3,
centred on his face with the eyes at 38% of the height, which excludes both neighbours.
Resize to 720×1080. Grade: saturation 0.90, brightness 0.98, contrast 1.12, green ×0.985
and blue ×1.02 to pull back the yellow room light, an elliptical vignette
(`0.04W, 0.02H → 0.96W, 0.88H`, Gaussian blur 0.24W, blend 0.88 toward `#090909`), then
lift blacks so the minimum is 9. Save at quality 90. A ready copy is in this session's
scratchpad at `faces/km-final.jpg`; regenerating it from the source with these numbers
gives the same file.

- [ ] **Step 4: Copy the résumé into `public/`**

Copy `../Resume/Kaustav_Mitra_AI_ML_Portfolio_Resume.pdf` (the one-pager, 81 KB) to
`public/kaustav-mitra-resume.pdf`. Byte-for-byte; the PDF is his, and nothing rewrites it.

- [ ] **Step 5: Add the fields to `ME`**

- [ ] **Step 6: Run the tests and the typecheck**

Run: `npx playwright test tests/contact.spec.ts --project=desktop && npm run build`
Expected: 2 passed; `tsc --noEmit` clean.

- [ ] **Step 7: Commit**

```bash
git add public/kaustav.jpg public/kaustav-mitra-resume.pdf src/data.ts tests/contact.spec.ts
git commit -m "feat: the portrait, the resume and the facts the contact card prints"
```

---

## Task 2: The card

**Files:**
- Create: `src/contact.ts`
- Modify: `src/sections.ts` (section 05 body and `mountSections`)
- Modify: `src/styles.css` (add card styles; delete `.contact-grid`, `.contact-card`, `.contact-kind`, `.contact-value`)
- Test: `tests/contact.spec.ts` (append)

**Interfaces:**
- Consumes: `ME` with the Task 1 fields.
- Produces:

```ts
export function contactMarkup(): string
export function mountContact(root: ParentNode): void
```

Structure: `#contact-card` > `.cc-portrait` (figure + `<img>`) + `.cc-body`
( `.cc-status` · `.cc-mail` with `<a>` and `button.cc-copy` · `.cc-facts` three
`.cc-fact` · `.cc-seeking` · `.cc-ctas` ). The footer stays as it is.

The seven assembly targets Task 4 needs, in order: `.cc-portrait`, `.cc-status`,
`.cc-mail`, `.cc-facts`, `.cc-seeking`, `.cc-ctas`, `.footer`.

- [ ] **Step 1: Write the failing test**

```ts
test('the email is present, correct and clickable', async ({ page }) => {
  await page.goto('/#contact')
  const mail = page.locator('.cc-mail a[href^="mailto:"]')
  await expect(mail).toHaveAttribute('href', 'mailto:km992@cornell.edu')
  await expect(mail).toHaveText('km992@cornell.edu')
})

test('the card prints only facts he actually stated', async ({ page }) => {
  await page.goto('/#contact')
  const text = await page.locator('#contact-card').innerText()
  expect(text).toContain('Ithaca, New York')
  expect(text).toContain('May 2028')
  expect(text).toMatch(/Summer 2027/)
  expect(text.toLowerCase()).not.toContain('replies within')   // never said it
  await expect(page.locator('.cc-ctas a')).toHaveCount(4)      // email, resume, github, linkedin
})

// Review Focus 5
test('the résumé button points at a file the site actually serves', async ({ page, request }) => {
  await page.goto('/#contact')
  const btn = page.locator('.cc-ctas [data-cta="resume"]')
  await expect(btn).toHaveAttribute('href', '/kaustav-mitra-resume.pdf')
  const res = await request.get('/kaustav-mitra-resume.pdf')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('pdf')
})

// Review Focus 2
test('a portrait that never loads does not collapse the card', async ({ page }) => {
  await page.route('**/kaustav.jpg', (r) => r.abort())
  await page.goto('/#contact')
  const box = await page.locator('.cc-portrait').boundingBox()
  expect(box!.height).toBeGreaterThan(200)
  await expect(page.locator('.cc-portrait img')).toHaveAttribute('alt', /Kaustav/)
})

test('the local time reads in his timezone', async ({ page }) => {
  await page.goto('/#contact')
  await expect(page.locator('.cc-fact', { hasText: 'Local time' })).toContainText(/\d{2}:\d{2} ET/)
})
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npx playwright test tests/contact.spec.ts --project=desktop`
Expected: FAIL — `#contact-card` does not exist.

- [ ] **Step 3: Implement `contactMarkup()` and `mountContact()` in `src/contact.ts`**

The CTA row renders email, GitHub and LinkedIn always, and an `<a data-cta="resume">`
second in the row, only when `ME.resume` is set. The local time is computed with
`Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: ME.timezone })`
and refreshed on an interval; no date library.

- [ ] **Step 4: Swap section 05's body in `src/sections.ts`**

Replace the `.contact-grid` block with `contactMarkup()`, keep the header and footer, and
call `mountContact(root)` from `mountSections`. The section needs `position: relative` for
Task 4's agents.

- [ ] **Step 5: Style it, and delete the old rules**

`.cc-*` rules; `.cc-portrait` carries `aspect-ratio: 2/3` so it holds its shape before the
image arrives (Review Focus 2). Remove `.contact-grid`, `.contact-card`, `.contact-kind`,
`.contact-value` from `styles.css`. Below 760px the grid is one column.

- [ ] **Step 6: Run the suite and the typecheck**

Run: `npx playwright test && npm run build`
Expected: all pass on both projects; `tsc --noEmit` clean.

- [ ] **Step 7: Commit**

```bash
git add src/contact.ts src/sections.ts src/styles.css tests/contact.spec.ts
git commit -m "feat: section 05 becomes a portrait card led by one email address"
```

---

## Task 3: Copy the address

**Files:**
- Modify: `src/contact.ts`
- Test: `tests/contact.spec.ts` (append)

**Interfaces:**
- Consumes: the `.cc-copy` button from Task 2.
- Produces: nothing further.

- [ ] **Step 1: Write the failing test**

```ts
test('the copy button puts the address on the clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/#contact')
  await page.locator('.cc-copy').click()
  await expect(page.locator('.cc-copy')).toHaveText(/copied/i)
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('km992@cornell.edu')
})

// Review Focus 1
test('no clipboard API means a fallback, not an exception', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { get: () => undefined })
  })
  await page.goto('/#contact')
  await page.locator('.cc-copy').click()
  expect(errors).toEqual([])
  // the address is selected instead, so the visitor can copy it by hand
  expect(await page.evaluate(() => String(window.getSelection()))).toContain('km992@cornell.edu')
})

// Review Focus 4
test('copy works by tap, and the controls are big enough for a thumb', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch-only')
  await page.goto('/#contact')
  await page.locator('.cc-copy').tap()
  await expect(page.locator('.cc-copy')).toHaveText(/copied/i)
  for (const sel of ['.cc-copy', '.cc-ctas a']) {
    for (const el of await page.locator(sel).all()) {
      const b = await el.boundingBox()
      expect(b!.height, sel).toBeGreaterThanOrEqual(44)
    }
  }
})
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npx playwright test tests/contact.spec.ts -g "copy|clipboard|thumb"`
Expected: FAIL — the button does nothing.

- [ ] **Step 3: Wire the button**

`navigator.clipboard?.writeText(ME.email)`, a 1400ms `is-done` state reading "Copied", and
on absence or rejection select the address with a `Range` so it can be copied by hand.

- [ ] **Step 4: Run the suite**

Run: `npx playwright test`
Expected: all pass on both projects.

- [ ] **Step 5: Commit**

```bash
git add src/contact.ts src/styles.css tests/contact.spec.ts
git commit -m "feat: copy the address, with a fallback for no clipboard API"
```

---

## Task 4: The crew assembles it

**Files:**
- Modify: `src/contact.ts`
- Test: `tests/contact.spec.ts` (append)

**Interfaces:**
- Consumes: `assemble(host, targets, specs, opts)` from `src/crew.ts`; `onFirstVisible`, `isStill`, `onStillChange` from `src/motion.ts`; the seven targets named in Task 2.
- Produces: nothing further; this is the last task.

Seven targets, seven agents, so none is reused — the rule section 04 learned the hard way.
Specs reuse the crew's names and the THINGS palette: `Frame #9AE6B4`, `Status #6AA8FF`,
`Address #FFB300`, `Facts #FF6F91`, `Scope #C792EA`, `Links #7FD1AE`, `Sign #FF3D00`.

- [ ] **Step 1: Write the failing test**

```ts
test('the crew assembles the card on reveal', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.getElementById('contact')!.scrollIntoView())
  let seen = 0
  for (let i = 0; i < 25; i++) {
    await page.waitForTimeout(100)
    seen = Math.max(seen, await page.locator('#contact .agent.is-live').count())
    if (seen > 0) break
  }
  expect(seen, 'no agent assembled the card').toBeGreaterThan(0)
  await expect(page.locator('.cc-status')).toHaveClass(/is-in/, { timeout: 6000 })
})

test('the email is reachable before and during the assembly', async ({ page }) => {
  await page.goto('/#contact')
  // no waiting, no settling: it must be right in the first frame it exists
  await expect(page.locator('.cc-mail a')).toHaveAttribute('href', 'mailto:km992@cornell.edu')
  await expect(page.locator('.cc-mail a')).toBeVisible()
})

// Review Focus 3
test('reduced motion gives a finished card and no crew', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  await page.goto('/#contact')
  await page.waitForTimeout(900)
  await expect(page.locator('#contact .agent.is-live')).toHaveCount(0)
  for (const sel of ['.cc-portrait', '.cc-status', '.cc-mail', '.cc-facts', '.cc-seeking', '.cc-ctas']) {
    await expect(page.locator(sel), sel).toHaveClass(/is-in/)
  }
  await ctx.close()
})

test('switching on reduced motion mid-assembly leaves nothing hanging', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.getElementById('contact')!.scrollIntoView())
  await page.waitForTimeout(250)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForTimeout(500)
  await expect(page.locator('#contact .agent.is-live')).toHaveCount(0)
})
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npx playwright test tests/contact.spec.ts --project=desktop -g "crew|reduced|reachable"`
Expected: FAIL — no agents exist in `#contact`.

- [ ] **Step 3: Hand the card to the crew**

In `mountContact`, `onFirstVisible(section, …)` calls `assemble()` with the seven targets
and specs. `assemble()` already reveals every target immediately when `isStill()`, so
reduced motion needs no branch here — but register `onStillChange` to hide and remove any
agent still live if it is switched on mid-flight.

- [ ] **Step 4: Run the suite and the typecheck**

Run: `npx playwright test && npm run build`
Expected: all pass on both projects.

- [ ] **Step 5: Commit, then update `progress.md`**

```bash
git add src/contact.ts tests/contact.spec.ts
git commit -m "feat: the crew assembles the contact card"
```

Add section 05 to the commit table and the open list. Commit as
`docs: record the section 05 rebuild`.

---

## Self-review

**Spec coverage.** Intent and the four goals → Tasks 2 (card, one obvious action), 1 (facts
as data), 1 and 2 (the face), 4 (the crew). Non-goals carry no tasks. Constraints →
Global Constraints. Content integrity → Task 1's data tests and Task 2's "only facts he
stated". The photograph → Task 1 Step 3, with the crop box and grade numbers pinned.
Data changes → Task 1. Approaches are history and need no task.

**Type consistency.** `ME.portrait`, `ME.status`, `ME.seeking`, `ME.timezone`,
`ME.graduating`, `ME.resume` are defined once in Task 1 and consumed unchanged in 2–4. The
seven target selectors are named in Task 2 and reused verbatim in Task 4.

**Proportion.** Four tasks against a ~130-line spec; the code blocks are tests and
signatures, with no function bodies transcribed.

**Review Focus coverage.** 1 → Task 3. 2 → Task 2. 3 → Task 4. 4 → Task 3 (tap, 44px).
5 → Task 1 (on disk, and a real PDF) and Task 2 (the href, and a 200 from the server).
All five have a named test.

**One gap found and closed while reviewing:** the first draft had Task 4 assert the email
only after the assembly finished, which would have passed even if the crew gated it. It now
asserts the address in the first frame it exists, with no waiting — which is the actual
anti-goal the spec names.
