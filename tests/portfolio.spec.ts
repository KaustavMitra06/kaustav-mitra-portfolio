import { devices, expect, test } from '@playwright/test'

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
      showcase: document.querySelectorAll('.stageview.is-in, .readout.is-in, .picklist.is-in').length,
      roles: document.querySelectorAll('.row.is-in').length,
      // section 04 is the wired graph now: two rails, not four tag panels
      skills: document.querySelectorAll('.sg-side.is-in').length,
      sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
    }))
    expect(state).toEqual({ showcase: 3, roles: 2, skills: 2, sideways: false })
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

test.describe('the project explorer', () => {
  test('every project is listed, with one selected and a live counter', async ({ page }) => {
    await page.goto('/')
    await page.locator('#explorer').scrollIntoViewIfNeeded()
    await page.waitForTimeout(2600)
    const state = await page.evaluate(() => ({
      listed: document.querySelectorAll('.pick').length,
      selected: document.querySelectorAll('.pick[aria-pressed="true"]').length,
      counter: `${document.querySelector('#ex-now')?.textContent}/${document.querySelector('#ex-total')?.textContent}`,
      techChips: document.querySelectorAll('.stack li svg').length,
    }))
    expect(state.listed).toBe(6)
    expect(state.selected).toBe(1)
    expect(state.counter).toBe('01/06')
    expect(state.techChips).toBeGreaterThan(0)      // every tech carries a mark
  })

  test('picking a project swaps the visual, the writing and the links', async ({ page }) => {
    await page.goto('/')
    await page.locator('#explorer').scrollIntoViewIfNeeded()
    await page.waitForTimeout(2600)
    const before = await page.evaluate(() => ({
      title: document.querySelector('#ex-title')?.textContent,
      vis: document.querySelector('#ex-art svg')?.getAttribute('class'),
    }))
    await page.click('.pick[data-i="4"]')          // Cornell AutoBoat — robotics, no public link
    await page.waitForTimeout(900)
    const after = await page.evaluate(() => ({
      title: document.querySelector('#ex-title')?.textContent,
      vis: document.querySelector('#ex-art svg')?.getAttribute('class'),
      counter: document.querySelector('#ex-now')?.textContent,
      links: document.querySelectorAll('.readout-links a').length,
      explained: !!document.querySelector('.readout-nolink'),
      words: document.querySelectorAll('.readout-desc .word').length,
      revealed: document.querySelectorAll('.readout-desc .word.is-in').length,
    }))
    expect(after.title).not.toBe(before.title)
    expect(after.vis).toContain('vis-robotics')    // the visual follows the category
    expect(after.counter).toBe('05')
    expect(after.links).toBe(0)                    // a project with no link shows none
    expect(after.explained).toBe(true)             // and says why instead
    expect(after.revealed).toBe(after.words)
  })

  test('arrows wrap around and the keyboard works', async ({ page }) => {
    await page.goto('/')
    await page.locator('#explorer').scrollIntoViewIfNeeded()
    await page.waitForTimeout(2600)
    for (let i = 0; i < 6; i++) { await page.click('#ex-next'); await page.waitForTimeout(220) }
    expect(await page.evaluate(() => document.querySelector('#ex-now')?.textContent)).toBe('01')
    await page.focus('#ex-next')
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(400)
    expect(await page.evaluate(() => document.querySelector('#ex-now')?.textContent)).toBe('02')
  })
})

test.describe('the experience chart', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 900, 'desktop layout')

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
        barText: rows.map((r) => [...r.querySelectorAll('.bar b')].map((b) => b.textContent)),
        gridFull: gl.length > 0 && gl.every((g) => g.getBoundingClientRect().height >= plotH - 2),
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
})

test.describe('opening a role', () => {
  test('a role opens on hover and stays open, and the keyboard works', async ({ page }) => {
    await page.goto('/')
    await page.locator('#experience').scrollIntoViewIfNeeded()
    await page.waitForTimeout(1000)
    const rows = page.locator('.row')
    const heads = page.locator('.row-head')
    // the head is the control: the row is `display: contents` once rotated
    await expect(heads.first()).toHaveAttribute('aria-expanded', 'false')
    await heads.first().hover()
    await page.waitForTimeout(700)
    await expect(heads.first()).toHaveAttribute('aria-expanded', 'true')
    await expect(rows.first().locator('.detail-inner')).toBeVisible()
    // sticky: moving within the same row does not collapse it
    await heads.first().hover()
    await page.waitForTimeout(300)
    await expect(heads.first()).toHaveAttribute('aria-expanded', 'true')
    // the other row takes over, and only one is ever open
    await heads.nth(1).hover()
    await page.waitForTimeout(700)
    await expect(heads.first()).toHaveAttribute('aria-expanded', 'false')
    expect(await page.locator('.row-head[aria-expanded="true"]').count()).toBe(1)
    // keyboard — with the pointer parked away from the chart, so this tests the
    // keyboard and not where a scroll happened to leave the cursor
    await page.mouse.move(0, 0)
    await heads.first().focus()
    await page.waitForTimeout(500)
    await expect(heads.first()).toHaveAttribute('aria-expanded', 'true')
  })

  test('an expanded row keeps 44px touch targets', async ({ page }) => {
    await page.goto('/')
    await page.locator('#experience').scrollIntoViewIfNeeded()
    await page.locator('.row-head').first().hover()
    await page.waitForTimeout(800)
    await expect(page.locator('.row-head').first()).toHaveAttribute('aria-expanded', 'true')
    // the head is what a finger actually lands on, and it is a real box in both
    // layouts — the row itself is `display: contents` once the chart rotates
    const heights = await page.evaluate(() =>
      [...document.querySelectorAll('.row-head')].map((r) => r.getBoundingClientRect().height))
    for (const h of heights) expect(h).toBeGreaterThanOrEqual(44)
  })

  test('the result rides on the AutoBoat row', async ({ page }) => {
    await page.goto('/')
    await page.locator('#experience').scrollIntoViewIfNeeded()
    await page.locator('.row-head').first().hover()
    await page.waitForTimeout(800)
    await expect(page.locator('.row').first().locator('.row-result')).toContainText('RoboBoat 2026')
  })
})

test.describe('education', () => {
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
    expect(m.courses).toBe(28)
    expect(new Set(m.codes).size).toBe(m.codes.length)
    expect(m.codes).toContain('CS 4820')
    expect(m.codes).toContain('CS 2110')
    expect(m.leadership).toBeGreaterThanOrEqual(6)
  })

  test('the nav reaches education and the sections renumber', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('header nav a[href="#education"]')).toHaveCount(1)
    const idx = await page.evaluate(() =>
      [...document.querySelectorAll('.band-index b')].map((b) => b.textContent))
    expect(idx).toEqual(['01', '02', '03', '04', '05'])
  })
})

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
    expect(deep!.height).toBeGreaterThan(deep!.width)
    expect(deep!.top).toBeLessThan(auto!.top)
    expect(deep!.height).toBeGreaterThan(auto!.height)
  })

  test('the year rail lines up with the tracks it measures', async ({ page }) => {
    await page.goto('/')
    await page.locator('#experience').scrollIntoViewIfNeeded()
    await page.waitForTimeout(1200)
    const m = await page.evaluate(() => {
      const top = (s: string) => Math.round(document.querySelector(s)!.getBoundingClientRect().top)
      return { axis: top('.chart-axis'), track: top('.track'), firstLine: top('.grid-line') }
    })
    // the rail is a sibling of the plot, so a head that grew would shift the scale
    expect(m.axis).toBe(m.track)
    expect(m.firstLine).toBe(m.track)
  })

  test('gridlines and the today marker cross the whole plot', async ({ page }) => {
    await page.goto('/')
    await page.locator('#experience').scrollIntoViewIfNeeded()
    await page.waitForTimeout(1200)
    const m = await page.evaluate(() => {
      const w = (el: Element) => Math.round(el.getBoundingClientRect().width)
      return {
        plot: w(document.querySelector('.chart-plot')!),
        lines: [...document.querySelectorAll('.grid-line')].map(w),
        today: w(document.querySelector('.grid-today')!),
      }
    })
    // inline left/width drive the horizontal chart and would otherwise win here
    for (const l of m.lines) expect(l).toBe(m.plot)
    expect(m.today).toBe(m.plot)
  })

  test('nothing scrolls sideways', async ({ page }) => {
    await page.goto('/')
    await page.locator('#education').scrollIntoViewIfNeeded()
    await page.waitForTimeout(1000)
    expect(await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  })
})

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

test.describe('on a touch screen', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 900, 'mobile layout')

  test('one tap opens a role, and a second tap closes it', async ({ page }) => {
    await page.goto('/')
    await page.locator('#experience').scrollIntoViewIfNeeded()
    await page.waitForTimeout(1000)
    const head = page.locator('.row-head').first()
    await head.tap()
    await page.waitForTimeout(600)
    await expect(head).toHaveAttribute('aria-expanded', 'true')
    await head.tap()
    await page.waitForTimeout(600)
    await expect(head).toHaveAttribute('aria-expanded', 'false')
  })

  test('tapping the track opens the role too', async ({ page }) => {
    await page.goto('/')
    await page.locator('#experience').scrollIntoViewIfNeeded()
    await page.waitForTimeout(1000)
    await page.locator('.track').first().tap()
    await page.waitForTimeout(600)
    await expect(page.locator('.row-head').first()).toHaveAttribute('aria-expanded', 'true')
  })

  test('the head never clips its own duration line', async ({ page }) => {
    for (const width of [320, 360, 393]) {
      await page.setViewportSize({ width, height: 760 })
      await page.goto('/')
      await page.locator('#experience').scrollIntoViewIfNeeded()
      await page.waitForTimeout(700)
      const clipped = await page.evaluate(() =>
        [...document.querySelectorAll('.row-head')].map((h) => h.scrollHeight - h.clientHeight))
      for (const over of clipped) expect(over, `clipped at ${width}px`).toBeLessThanOrEqual(0)
    }
  })
})

test('a collapsed role is hidden from assistive tech, not just from view', async ({ page }) => {
  await page.goto('/')
  await page.locator('#experience').scrollIntoViewIfNeeded()
  await page.waitForTimeout(900)
  await page.locator('.row-head').first().hover()
  await page.waitForTimeout(700)
  const vis = await page.evaluate(() =>
    [...document.querySelectorAll('.detail-inner')].map((d) => getComputedStyle(d).visibility))
  // aria-expanded="false" has to mean something: the closed one is not readable
  expect(vis[0]).toBe('visible')
  expect(vis[1]).toBe('hidden')
})

test('calm mode on a phone does not print the two roles on top of each other', async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices['Pixel 5'], reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.goto('/')
  await page.locator('#education').scrollIntoViewIfNeeded()
  await page.waitForTimeout(800)
  const boxes = await page.evaluate(() =>
    [...document.querySelectorAll('.row-detail')].map((d) => {
      const b = d.getBoundingClientRect()
      return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }
    }))
  expect(boxes).toHaveLength(2)
  for (const b of boxes) expect(b.h).toBeGreaterThan(0)
  // they must stack, not share a cell
  const [first, second] = boxes
  expect(second!.top).toBeGreaterThanOrEqual(first!.bottom - 1)
  await ctx.close()
})

/**
 * The topbar wraps to two rows on narrow screens, so its height is measured at
 * runtime into --topbar-h. Without a matching scroll-margin-top, a nav click
 * parks the band's index number behind the bar.
 */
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

// The long-standing sideways scroll. The crew park their agents at
// `host.width + 50` while flying in and out, which widens the document — and
// a wider document makes every fixed, full-bleed element (.grain, .topbar)
// render at that inflated width, so the whole page sits shifted with a dead
// band down the right. Reported on an iPhone SE, where it was 57px.
//
// Sampled repeatedly, not once: the existing check in this file looks at a
// fixed 2200ms and misses the 2.1-2.9s peak when the agents retreat.
test('the page never scrolls sideways, at any point in the animation', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/')
  const worst: { band: string; over: number }[] = []
  for (const id of ['work', 'experience', 'education', 'skills', 'contact']) {
    await page.evaluate((i) => document.getElementById(i)!.scrollIntoView({ block: 'center' }), id)
    let over = 0
    for (let i = 0; i < 24; i++) {
      await page.waitForTimeout(160)
      over = Math.max(over, await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ))
    }
    if (over > 0) worst.push({ band: id, over })
  }
  expect(worst, 'bands that widened the document').toEqual([])
})
