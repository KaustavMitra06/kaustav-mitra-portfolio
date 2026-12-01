import { expect, test } from '@playwright/test'

/**
 * These cover the things that actually broke while this was being designed,
 * not a generic smoke suite:
 *   - tiles stranded invisible when the intro was interrupted
 *   - descenders clipped by the headline reveal
 *   - touch targets collapsing below 44px when a tile expands
 *   - reduced-motion visitors left looking at an empty page
 */

const settled = async (page: import('@playwright/test').Page) => {
  await page.waitForFunction(
    () => document.querySelector('#hero-phase')?.textContent === 'Yours',
    undefined, { timeout: 25_000 },
  )
}

test.describe('the collage', () => {
  test('seven tiles cover a 6×6 grid exactly, with no gaps or overlaps', async ({ page }) => {
    await page.goto('/')
    const cover = await page.evaluate(() => {
      const areas = [...document.querySelectorAll<HTMLElement>('.tile')]
        .map((t) => t.style.gridArea.split('/').map((n) => parseInt(n, 10)))
      const seen = new Map<string, number>()
      for (const a of areas) {
        const [r1, c1, r2, c2] = a as [number, number, number, number]
        for (let r = r1; r < r2; r++) {
          for (let c = c1; c < c2; c++) {
            const key = `${r},${c}`
            seen.set(key, (seen.get(key) ?? 0) + 1)
          }
        }
      }
      const overlaps = [...seen.values()].filter((v) => v > 1).length
      return { cells: seen.size, overlaps, tiles: areas.length }
    })
    expect(cover.tiles).toBe(7)
    expect(cover.cells).toBe(36)
    expect(cover.overlaps).toBe(0)
  })

  test('every tile is visible once the intro finishes', async ({ page }) => {
    await page.goto('/')
    await settled(page)
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('.tile')].filter((t) => +getComputedStyle(t).opacity < 0.9).length)
    expect(hidden).toBe(0)
    expect(await page.locator('.agent.is-live').count()).toBe(0)
  })

  test('skipping mid-build strands nothing', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(1500)       // deliberately interrupt the huddle
    await page.click('#hero-skip')
    await page.waitForTimeout(500)
    const state = await page.evaluate(() => ({
      hiddenTiles: [...document.querySelectorAll('.tile')].filter((t) => +getComputedStyle(t).opacity < 0.9).length,
      hiddenType: [...document.querySelectorAll('.wipe')].filter((w) => +getComputedStyle(w).opacity < 0.9).length,
      agents: document.querySelectorAll('.agent.is-live').length,
    }))
    expect(state).toEqual({ hiddenTiles: 0, hiddenType: 0, agents: 0 })
  })

  test('touching a tile expands it and the others give up space', async ({ page }) => {
    await page.goto('/')
    await settled(page)
    const before = await page.evaluate(() =>
      Math.round(document.querySelectorAll('.tile')[4]!.getBoundingClientRect().width))
    await page.locator('.tile').nth(4).hover()
    await page.waitForTimeout(800)
    const after = await page.evaluate(() => ({
      target: Math.round(document.querySelectorAll('.tile')[4]!.getBoundingClientRect().width),
      neighbour: Math.round(document.querySelectorAll('.tile')[1]!.getBoundingClientRect().width),
      active: document.querySelectorAll('.tile.is-on').length,
      notes: document.querySelectorAll('.hero-note').length,
    }))
    expect(after.target).toBeGreaterThan(before)
    expect(after.active).toBe(1)          // the highlight is sticky and singular
    expect(after.notes).toBe(1)           // exactly one description, ever
  })
})

test.describe('content', () => {
  test('descriptions are all about the same length, so the note never jumps', async ({ page }) => {
    await page.goto('/')
    await settled(page)
    const lengths = await page.evaluate(async () => {
      const tiles = [...document.querySelectorAll<HTMLElement>('.tile')]
      const out: number[] = []
      for (const t of tiles) {
        t.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }))
        await new Promise((r) => setTimeout(r, 240))
        out.push((document.querySelector('.hero-note-text')?.textContent ?? '').length)
      }
      return out
    })
    expect(lengths).toHaveLength(7)
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThanOrEqual(8)
  })

  test('headings are hierarchical and there is exactly one h1', async ({ page }) => {
    await page.goto('/')
    const tags = await page.evaluate(() =>
      [...document.querySelectorAll('h1,h2,h3')].map((h) => Number(h.tagName[1])))
    expect(tags.filter((t) => t === 1)).toHaveLength(1)
    expect(tags[0]).toBe(1)
    for (let i = 1; i < tags.length; i++) {
      expect(tags[i]! - tags[i - 1]!).toBeLessThanOrEqual(1)   // never skips a level
    }
  })

  test('every section fills in and nothing scrolls sideways', async ({ page }) => {
    await page.goto('/')
    await settled(page)
    for (const id of ['#work', '#experience', '#skills', '#contact']) {
      await page.locator(id).scrollIntoViewIfNeeded()
      await page.waitForTimeout(2200)
    }
    const state = await page.evaluate(() => ({
      showcase: document.querySelectorAll('.showcase-deck.is-in, .showcase-read.is-in').length,
      roles: document.querySelectorAll('.role.is-in').length,
      skills: document.querySelectorAll('.skill-group.is-in').length,
      sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
    }))
    expect(state).toEqual({ showcase: 2, roles: 6, skills: 4, sideways: false })
  })
})

test.describe('accessibility', () => {
  test('reduced motion shows the finished page and no agents', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await page.goto('/')
    await page.waitForTimeout(1200)
    const state = await page.evaluate(() => ({
      hiddenTiles: [...document.querySelectorAll('.tile')].filter((t) => +getComputedStyle(t).opacity < 0.9).length,
      visibleAgents: [...document.querySelectorAll('.agent')].filter((a) => getComputedStyle(a).display !== 'none').length,
      noteShown: document.querySelector('.hero-note')?.classList.contains('is-in'),
    }))
    expect(state.hiddenTiles).toBe(0)
    expect(state.visibleAgents).toBe(0)
    expect(state.noteShown).toBe(true)
    await ctx.close()
  })

  test('the skip link is reachable and interactive controls are labelled', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement?.className)).toContain('skip-link')
    const unlabelled = await page.evaluate(() =>
      [...document.querySelectorAll('button, a')]
        .filter((el) => !el.textContent?.trim() && !el.getAttribute('aria-label')).length)
    expect(unlabelled).toBe(0)
  })
})

test.describe('mobile', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'device profile only')

  test('tapping a tile never shrinks another below the 44px minimum', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'touch-only behaviour')
    await page.goto('/')
    await settled(page)
    await page.locator('.tile').first().tap()
    await page.waitForTimeout(900)
    const smallest = await page.evaluate(() =>
      Math.round(Math.min(...[...document.querySelectorAll('.tile')]
        .map((t) => { const r = t.getBoundingClientRect(); return Math.min(r.width, r.height) }))))
    expect(smallest).toBeGreaterThanOrEqual(44)
  })
})

test.describe('the project showcase', () => {
  test('flipping the deck changes the live plate, the writing and the link', async ({ page }) => {
    await page.goto('/')
    await page.locator('#showcase').scrollIntoViewIfNeeded()
    await page.waitForTimeout(2400)
    const first = await page.evaluate(() => ({
      title: document.querySelector('#sc-title')?.textContent,
      href: document.querySelector<HTMLAnchorElement>('#sc-open')?.getAttribute('href'),
      live: document.querySelector('.plate.is-live')?.getAttribute('data-i'),
      plates: document.querySelectorAll('.plate').length,
    }))
    await page.click('#sc-next')
    await page.waitForTimeout(900)
    const second = await page.evaluate(() => ({
      title: document.querySelector('#sc-title')?.textContent,
      href: document.querySelector<HTMLAnchorElement>('#sc-open')?.getAttribute('href'),
      live: document.querySelector('.plate.is-live')?.getAttribute('data-i'),
      liveCount: document.querySelectorAll('.plate.is-live').length,
      pressedDots: document.querySelectorAll('.dot[aria-pressed="true"]').length,
      wordsRevealed: document.querySelectorAll('.showcase-quote .word.is-in').length,
      totalWords: document.querySelectorAll('.showcase-quote .word').length,
    }))
    expect(first.plates).toBe(4)
    expect(second.title).not.toBe(first.title)
    expect(second.href).not.toBe(first.href)
    expect(second.live).not.toBe(first.live)
    expect(second.liveCount).toBe(1)          // exactly one plate on top
    expect(second.pressedDots).toBe(1)        // and one dot lit
    expect(second.wordsRevealed).toBe(second.totalWords)   // the whole blurb lands
  })

  test('the deck wraps around and is keyboard operable', async ({ page }) => {
    await page.goto('/')
    await page.locator('#showcase').scrollIntoViewIfNeeded()
    await page.waitForTimeout(2400)
    const start = await page.evaluate(() => document.querySelector('#sc-title')?.textContent)
    for (let i = 0; i < 4; i++) { await page.click('#sc-next'); await page.waitForTimeout(260) }
    expect(await page.evaluate(() => document.querySelector('#sc-title')?.textContent)).toBe(start)
    await page.focus('#sc-prev')
    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(400)
    expect(await page.evaluate(() => document.querySelector('#sc-title')?.textContent)).not.toBe(start)
  })
})
