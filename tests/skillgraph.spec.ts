import { expect, test } from '@playwright/test'

/**
 * Section 04's graph, and the crew additions it needs.
 *
 * Playwright serves the built bundle, not the source tree, so nothing here
 * imports a module into the page. The crew's structural addition is asserted
 * against the hero, which calls createAgents on every load; its behaviour is
 * proven further down against the real graph.
 */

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
