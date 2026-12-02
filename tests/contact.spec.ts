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
