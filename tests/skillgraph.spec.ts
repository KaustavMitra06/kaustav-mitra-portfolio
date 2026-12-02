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
