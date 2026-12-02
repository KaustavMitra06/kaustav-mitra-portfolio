import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { localTime, zoneLabel } from '../src/clock'
import { TARGETS, collectTargets } from '../src/assembly'
import { ME } from '../src/data'

test('the card has a portrait on disk and the facts it prints', () => {
  expect(ME.portrait).toBe('kaustav.jpg')
  expect(existsSync('public/' + ME.portrait)).toBe(true)
  expect(ME.status).toEqual({ open: true, from: 'Summer 2027' })
  expect(ME.timezone).toBe('America/New_York')
  expect(ME.graduating).toBe('May 2028')
  expect(ME.seeking).toEqual([
    'Machine learning', 'Software engineering', 'Perception', 'Applied research', 'Full-stack',
  ])
})

// Review Focus 5
test('the résumé it links to is a PDF that exists', () => {
  expect(ME.resume).toBe('kaustav-mitra-resume.pdf')
  expect(existsSync('public/' + ME.resume)).toBe(true)
  expect(readFileSync('public/' + ME.resume).subarray(0, 5).toString()).toBe('%PDF-')
})

test('the email is present, correct and clickable', async ({ page }) => {
  await page.goto('/#contact')
  const mail = page.locator('.cc-mail a[href^="mailto:"]')
  await expect(mail).toHaveAttribute('href', 'mailto:km992@cornell.edu')
  await expect(mail).toHaveText('km992@cornell.edu')
})

test('the card prints only facts he actually stated', async ({ page }) => {
  await page.goto('/#contact')
  const text = await page.locator('#contact-card').innerText()
  expect(text).toContain('Woodinville, Washington')
  expect(text).toContain('May 2028')
  // Case-insensitive: the status row is `text-transform: uppercase`, which
  // innerText reflects, and the spec's own mock shows it as "SUMMER 2027".
  // The claim is what is under test, not the casing CSS renders it in.
  expect(text).toMatch(/summer 2027/i)
  expect(text.toLowerCase()).not.toContain('replies within')   // never said it
  await expect(page.locator('.cc-ctas a')).toHaveCount(4)      // email, resume, github, linkedin
})

// Review Focus 5
test('the résumé button points at a file the site actually serves', async ({ page, request }) => {
  await page.goto('/#contact')
  const btn = page.locator('.cc-ctas [data-cta="resume"]')
  await expect(btn).toHaveAttribute('href', './kaustav-mitra-resume.pdf')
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

test('the clock fact prints a real time and its zone', async ({ page }) => {
  await page.goto('/#contact')
  await expect(page.locator('.cc-fact', { hasText: 'His time now' }))
    .toContainText(/\d{2}:\d{2} E[SD]T/)
})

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
test('copy works by tap, and the controls are big enough for a thumb', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, 'touch-only')
  // Without this grant Chromium denies writeText and the button correctly
  // takes its fallback branch — which would test the fallback, not the tap.
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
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

test('the crew assembles the card on reveal', async ({ page }) => {
  await page.goto('/')
  // The card, not the band: on a phone the card is taller than the viewport,
  // so parking the band's header at the top never brings enough of the card
  // into view to trigger anything. A reader scrolls to the card.
  await page.evaluate(
    () => document.getElementById('contact-card')!.scrollIntoView({ block: 'center' }),
  )
  let seen = 0
  for (let i = 0; i < 25; i++) {
    await page.waitForTimeout(100)
    seen = Math.max(seen, await page.locator('#contact .agent.is-live').count())
    if (seen > 0) break
  }
  expect(seen, 'no agent assembled the card').toBeGreaterThan(0)

  // Review finding 4: `seen > 0` passed for an implementation where one agent
  // did all seven jobs — the exact reuse regression section 04 shipped once.
  // Seven distinct names is what actually pins it.
  const names = await page.locator('#contact .agent .agent-tag').allTextContents()
  expect(names.sort(), 'one agent per target, none reused')
    .toEqual(['Address', 'Facts', 'Frame', 'Links', 'Scope', 'Sign', 'Status'])

  // Review finding 3's observable half: every target reaches the crew, not
  // just the one the old test happened to name.
  for (const sel of TARGETS) {
    await expect(page.locator(sel), sel).toHaveClass(/is-in/, { timeout: 6000 })
  }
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

// Review finding 8: the old assertion matched /\d{2}:\d{2} ET/, which a clock
// printing UTC — or the test machine's own time — would satisfy.
test('the clock reads in his timezone, not the machine it runs on', () => {
  // 16:00 UTC on 1 July is 12:00 at Cornell (EDT, UTC-4).
  expect(localTime(ME.timezone, new Date('2026-07-01T16:00:00Z'))).toBe('12:00')
  // 16:00 UTC on 1 January is 11:00 (EST, UTC-5). Same call, no DST branch.
  expect(localTime(ME.timezone, new Date('2026-01-01T16:00:00Z'))).toBe('11:00')
})

// Review finding 1: the spec's one anti-goal is "anything that delays the
// email". The old guard used toBeVisible(), which Playwright satisfies at
// opacity 0 — it could only fail if the <a> were missing outright. The
// address was in fact unreadable for ~1.6s on desktop and ~2.0s on mobile.
test('the address is readable in the first frame, not after the assembly', async ({ page }) => {
  await page.goto('/#contact')
  const opacity = await page.locator('.cc-mail').evaluate((el) => getComputedStyle(el).opacity)
  expect(opacity, 'the address must not fade in').toBe('1')
  await expect(page.locator('.cc-mail a')).toHaveAttribute('href', 'mailto:km992@cornell.edu')
})

// Review finding 2: vite.config.ts sets `base: './'` so the built site works
// from a subpath, but the two public/ assets were hard-coded root-absolute.
// Served under /portfolio/ the portrait and the résumé both 404 — the dead
// Résumé button the spec names as an anti-goal.
test('the assets are base-relative, so a subpath host still serves them', async ({ page }) => {
  await page.goto('/#contact')
  for (const sel of ['.cc-portrait img', '.cc-ctas [data-cta="resume"]']) {
    const attr = await page.locator(sel).evaluate(
      (el) => el.getAttribute('src') ?? el.getAttribute('href'),
    )
    expect(attr, `${sel} must not be root-absolute`).not.toMatch(/^\//)
  }
  // …and they still resolve to the real files from the page they sit on.
  const urls = await page.locator('.cc-portrait img, .cc-ctas [data-cta="resume"]').evaluateAll(
    (els) => els.map((el) => (el as HTMLImageElement).src || (el as HTMLAnchorElement).href),
  )
  for (const u of urls) expect((await page.request.get(u)).status(), u).toBe(200)
})

// Review finding 3: the seven targets were collected with a `.filter(non-null)`,
// so renaming or moving one silently shortened the list. assemble() then takes
// `specs.slice(0, n)`, the missing target never gets `is-in`, and because every
// target starts at opacity 0 it stays invisible forever — behind a green suite.
test('a missing target is caught, not quietly dropped', () => {
  const full = { querySelector: () => ({}) } as unknown as ParentNode
  expect(collectTargets(full)).toHaveLength(7)

  const noFooter = {
    querySelector: (s: string) => (s === '.footer' ? null : {}),
  } as unknown as ParentNode
  expect(collectTargets(noFooter), 'an incomplete set must be refused').toBeNull()
})

// Review finding 5: the button's static aria-label overrode its text as the
// accessible name, so a screen-reader user got no "Copied" — and in the
// fallback case, no instruction at all, which is the one case where the
// visitor has to do something.
test('the copy result is announced, not just shown', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/#contact')
  const status = page.locator('.cc-copy-status')
  await expect(status).toHaveAttribute('aria-live', 'polite')
  await expect(status).toHaveText('')
  await page.locator('.cc-copy').click()
  await expect(status).toHaveText(/copied/i)
})

test('the fallback tells a screen reader what to do', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { get: () => undefined })
  })
  await page.goto('/#contact')
  await page.locator('.cc-copy').click()
  await expect(page.locator('.cc-copy-status')).toHaveText(/selected/i)
})

// The spec says folding the status board into the card fixes "a real defect
// visible in the prototype — A's body is shorter than its portrait, which
// left a dead gap above the buttons". It did not: measured 92-104px of empty
// card below the CTA row at 900, 1100 and 1440.
test('the body fills the card rather than leaving a dead band under it', async ({ page }) => {
  test.skip(page.viewportSize()!.width < 760, 'one column below 760: no portrait to match')
  await page.goto('/#contact')
  const gap = await page.evaluate(() => {
    const card = document.querySelector('#contact-card')!.getBoundingClientRect()
    const ctas = document.querySelector('.cc-ctas')!.getBoundingClientRect()
    return Math.round(card.bottom - ctas.bottom)
  })
  expect(gap, 'empty card below the CTA row').toBeLessThan(44)
})

// He reported never seeing the card get built. onFirstVisible watched the
// whole band — header, card and footer — so 20% of the band was satisfied by
// the header alone: measured, the crew fired at scrollY 5100 with the card
// 13% on screen and had finished by the time it was fully in view. Same
// family as section 04's "toured off screen at page load".
test('the crew waits until the card is actually on screen', async ({ page }) => {
  await page.goto('/')
  await page.waitForTimeout(1200)
  let firedAt: number | null = null
  for (let y = 3000; y < 9000 && firedAt === null; y += 150) {
    await page.evaluate((v) => window.scrollTo(0, v), y)
    await page.waitForTimeout(90)
    firedAt = await page.evaluate(() => {
      if (!document.querySelector('#contact .agent')) return null
      const r = document.querySelector('#contact-card')!.getBoundingClientRect()
      const seen = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0))
      // "Well in view" has two readings and the right one depends on which is
      // bigger, the card or the screen. On a desktop the card is 450px in a
      // 900px window, so half OF THE CARD is the meaningful measure. On a
      // phone it is 841px in a 727px window — half of it cannot be on screen
      // at once while any of the band header is, so the measure that carries
      // the meaning is how much of the SCREEN it fills. Asserting only the
      // first is how the blank-card bug got past this test.
      return Math.max(seen / r.height, seen / innerHeight)
    })
  }
  expect(firedAt, 'the crew never ran').not.toBeNull()
  expect(firedAt!, 'the card must be well in view before the crew starts')
    .toBeGreaterThan(0.33)
})

// He asked for software engineering to be named explicitly: "say I'm looking
// for SWE as well". Sourced from him directly, and from his résumé's own
// headline ("AI / Machine Learning · Software Engineering").
test('the card says he is looking for software engineering', async ({ page }) => {
  await page.goto('/#contact')
  await expect(page.locator('.cc-seeking li', { hasText: 'Software engineering' }))
    .toHaveCount(1)
})

// He asked for the lede under "Let's Talk" to stop wrapping badly. The
// failure it had was an orphan: "…perception and applied / research."
test('no band lede ends on an orphaned word', async ({ page }) => {
  await page.goto('/')
  const worst = await page.evaluate(() => {
    let out = { id: '', ratio: 1 }
    for (const p of document.querySelectorAll('.band-lede')) {
      const r = document.createRange()
      r.selectNodeContents(p)
      const lines = [...r.getClientRects()].filter((b) => b.width > 1)
      if (lines.length < 2) continue
      const widest = Math.max(...lines.map((l) => l.width))
      const ratio = lines[lines.length - 1]!.width / widest
      if (ratio < out.ratio) out = { id: p.closest('section')!.id, ratio }
    }
    return out
  })
  expect(worst.ratio, `last line of #${worst.id} is a stub`).toBeGreaterThan(0.25)
})

// He reported the portrait looking bad on a phone, twice. The first cause
// was a 4:3 frame over a 2:3 photograph, which showed half the image and cut
// his hair off the top. The second was the opposite: tall enough to show the
// whole head, but 416px of a 667px iPhone SE screen, so the address was
// pushed below the fold.
//
// So there are two requirements, and the earlier "shows >80% of the image"
// proxy captured neither honestly. These assert them directly.
const HEAD_TOP = 0.10   // top of his hair, as a fraction of the source image
const HEAD_BOTTOM = 0.62 // his chin

async function portraitWindow(page: import('@playwright/test').Page) {
  await page.waitForFunction(
    () => (document.querySelector('.cc-portrait img') as HTMLImageElement)?.naturalWidth > 0,
  )
  return page.evaluate(() => {
    const f = document.querySelector('.cc-portrait')!.getBoundingClientRect()
    const img = document.querySelector<HTMLImageElement>('.cc-portrait img')!
    const cs = getComputedStyle(img)
    const scaledH = (img.naturalHeight / img.naturalWidth) * f.width
    const yPct = parseFloat(cs.objectPosition.split(' ')[1]!) / 100
    const offset = (scaledH - f.height) * yPct
    return { top: offset / scaledH, bottom: (offset + f.height) / scaledH,
             frameH: f.height, vh: window.innerHeight }
  })
}

test('the phone portrait shows his whole head', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the one-column portrait only exists below 760px')
  await page.goto('/#contact')
  const w = await portraitWindow(page)
  expect(w.top, 'top of the crop is below his hairline').toBeLessThan(HEAD_TOP)
  expect(w.bottom, 'bottom of the crop is above his chin').toBeGreaterThan(HEAD_BOTTOM)
})

test('the phone portrait does not eat the screen', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the one-column portrait only exists below 760px')
  await page.goto('/#contact')
  const w = await portraitWindow(page)
  expect(w.frameH / w.vh, 'share of the viewport the portrait takes').toBeLessThan(0.5)
})
// The zone label used to be the literal string "ET" concatenated in markup,
// in a file whose docblock says nothing in it is a fact. Moving him to
// Pacific would have left the card reading "Woodinville · 05:42 ET".
test('the zone label is derived from the timezone, never typed', () => {
  expect(zoneLabel('America/Los_Angeles', new Date('2026-07-01T16:00:00Z'))).toBe('PDT')
  expect(zoneLabel('America/Los_Angeles', new Date('2026-01-01T16:00:00Z'))).toBe('PST')
  expect(zoneLabel('America/New_York', new Date('2026-01-01T16:00:00Z'))).toBe('EST')
})

// Home and clock are deliberately different: he is from Woodinville and at
// Cornell during term, so the useful hour to reach him is Eastern. The labels
// have to carry that, or "Based in Woodinville, Washington · Local time 03:29
// EST" reads as a contradiction.
test('home and the clock are labelled so they cannot read as a contradiction', async ({ page }) => {
  await page.goto('/#contact')
  const text = await page.locator('#contact-card').innerText()
  expect(text).toContain(ME.location)
  expect(text).toContain(zoneLabel(ME.timezone))
  // The place label must not claim the clock belongs to it.
  // Scoped to the facts grid: .cc-fact-k is also the "Looking for" heading.
  const labels = await page.locator('.cc-facts .cc-fact-k').allTextContents()
  expect(labels.map((l) => l.toLowerCase())).toEqual(['home', 'his time now', 'graduating'])
})

test('the clock is Eastern even though home is Pacific', () => {
  expect(ME.location).toContain('Woodinville')
  expect(ME.timezone).toBe('America/New_York')
})

/**
 * "The photo on the bottom should not be cropped — I would prefer if it was
 * the regular dimensions of the other one, just smaller."
 *
 * The phone frame was sized by height alone (`aspect-ratio: auto` plus a
 * clamp), which left a 333×293 box holding a 2:3 photograph. `cover` then
 * threw away 41% of it — the result was an extreme close-up of his face with
 * the top of his hair and the bottom of his jaw outside the frame. The desktop
 * column is 2:3 and shows the whole picture; the phone now does the same thing
 * at the desktop column's minimum width.
 */
async function portraitCoverage(page: import('@playwright/test').Page) {
  await page.waitForFunction(
    () => (document.querySelector('.cc-portrait img') as HTMLImageElement)?.naturalWidth > 0,
  )
  return page.evaluate(() => {
    const f = document.querySelector('.cc-portrait')!.getBoundingClientRect()
    const img = document.querySelector<HTMLImageElement>('.cc-portrait img')!
    // The scale `cover` picks is whichever axis needs the most magnification.
    const k = Math.max(f.width / img.naturalWidth, f.height / img.naturalHeight)
    return {
      x: f.width / (img.naturalWidth * k),    // share of the source left to right
      y: f.height / (img.naturalHeight * k),  // share of it top to bottom
      w: f.width, h: f.height, vh: window.innerHeight,
    }
  })
}

test('the phone portrait shows the whole photograph, not a crop of it', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the one-column portrait only exists below 760px')
  await page.goto('/#contact')
  const c = await portraitCoverage(page)
  expect(c.y, 'share of the photograph visible top to bottom').toBeGreaterThan(0.98)
  expect(c.x, 'share of the photograph visible left to right').toBeGreaterThan(0.98)
})

test('the phone portrait is the desktop frame, smaller — not a different shape', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the one-column portrait only exists below 760px')
  await page.goto('/#contact')
  const c = await portraitCoverage(page)
  expect(c.w / c.h, 'the frame is 2:3, as it is on a desktop').toBeCloseTo(2 / 3, 2)
  expect(c.h / c.vh, 'share of the viewport the portrait takes').toBeLessThan(0.5)
})

/**
 * Tapping CONTACT in the nav used to land the visitor on a blank card.
 *
 * Everything the crew opens starts at `opacity: 0`, and the crew is started
 * by `onFirstVisible(card, …, 0.55)` — 55% of the CARD. On a 375×667 phone
 * the card is 831px tall, and the anchor lands it at top 336, so 331px of it
 * show: ratio 0.40 against a demand of 0.55. The observer never fired, the
 * crew never ran, and the card stayed empty — the email address, which is
 * deliberately never gated, was the only thing on it — until the visitor
 * scrolled further down of their own accord.
 */
test('tapping CONTACT does not land the visitor on a blank card', async ({ page }) => {
  await page.goto('/#contact')
  for (const sel of ['.cc-portrait', '.cc-status', '.cc-facts', '.cc-seeking', '.cc-ctas', '.footer']) {
    await expect(page.locator(sel), `${sel} never opened`).toHaveClass(/is-in/, { timeout: 9000 })
  }
})
