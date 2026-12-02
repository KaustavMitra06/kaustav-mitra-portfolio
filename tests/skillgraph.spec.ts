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

test('the graph renders every tool once, with derived counts', async ({ page }) => {
  await page.goto('/#skills')
  await expect(page.locator('#skillgraph .sg-tool')).toHaveCount(27)
  await expect(page.locator('#skillgraph .sg-node')).toHaveCount(7)
  await expect(page.locator('#tool-github .sg-count')).toHaveText('7')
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
test('tapping a tool selects it, and tapping a node navigates', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'touch-only: this is exactly the bug hover() cannot catch')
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
  // .sg-where is a sibling of the .sg-tool button, not a child: an <a> inside
  // a <button> is invalid HTML and breaks the keyboard semantics of both.
  const first = page.locator('#skillgraph .sg-tool-item').first()
  await expect(first.locator('.sg-where a').first()).toBeVisible()
  await expect(first.locator('.sg-where a').first()).toHaveAttribute('href', /#work\//)
})
