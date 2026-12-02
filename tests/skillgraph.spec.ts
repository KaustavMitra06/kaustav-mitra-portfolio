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
  // The per-tool link line used to stand in for the wires here. It is what
  // made the palette four screens long, and it repeated the same seven
  // project names twenty-seven times; the readout carries that connection
  // now, for the tool you picked. The tools themselves read in two columns.
  const cols = await page.locator('#skillgraph .sg-tools').evaluate(
    (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)
  expect(cols, 'the narrow palette is two columns').toBe(2)
  await page.locator('#skillgraph .sg-tool').first().click()
  await expect(page.locator('.sg-readout')).toContainText('used in')
  await expect(page.locator('.sg-readout')).toContainText('ASL')
})

/**
 * The wire layer exists above 820px only — that is the design, not a gap. Its
 * absence below the breakpoint is covered by the stacked-list test above.
 */
test.describe('the wire layer', () => {
  test.skip(({ isMobile }) => !!isMobile, 'wires are not drawn below 820px')

  test('one wire per real use, and nothing else', async ({ page }) => {
    await page.goto('/#skills')
    await page.locator('.sg-side.is-in').nth(1).waitFor()   // nothing tours until armed
    await expect(page.locator('#sg-wires .sg-wire')).toHaveCount(41)
    const pairs = await page.locator('#sg-wires .sg-wire').evaluateAll((ws) =>
      ws.map((w) => `${w.getAttribute('data-tool-id')}->${w.getAttribute('data-slug')}`))
    expect(new Set(pairs).size).toBe(41)
    expect(pairs.filter((p) => p.startsWith('github->'))).toHaveLength(7)
  })

  test('selecting a tool lights exactly its own wires', async ({ page }) => {
    await page.goto('/#skills')
    await page.locator('.sg-side.is-in').nth(1).waitFor()   // nothing tours until armed
    await page.locator('#tool-python').focus()
    const lit = await page.locator('#sg-wires .sg-wire.is-lit').evaluateAll((ws) =>
      ws.map((w) => w.getAttribute('data-slug')).sort())
    expect(lit).toEqual(['asl', 'autoboat', 'deeptracer', 'florasense'])
  })

  test('wires stay in register after a resize', async ({ page }) => {
    await page.goto('/#skills')
    await page.locator('.sg-side.is-in').nth(1).waitFor()   // nothing tours until armed
    await expect(page.locator('#sg-wires .sg-wire')).toHaveCount(41)
    const before = await page.locator('#sg-wires .sg-wire').first().getAttribute('d')
    await page.setViewportSize({ width: 1100, height: 900 })
    await page.waitForFunction((d) =>
      document.querySelector('#sg-wires .sg-wire')?.getAttribute('d') !== d, before)
    const after = await page.locator('#sg-wires .sg-wire').first().getAttribute('d')
    expect(after).not.toBe(before)
  })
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

/** The tours live with the wires: above 820px only. */
test.describe('the crew', () => {
  test.skip(({ isMobile }) => !!isMobile, 'the crew works the wire layer, which phones do not get')

  test('a tool with many wires sends one agent per wire, in parallel', async ({ page }) => {
    await page.goto('/#skills')
    await page.locator('.sg-side.is-in').nth(1).waitFor()   // nothing tours until armed
    await page.locator('#tool-github').focus()
    // 7 agents at a 90ms stagger: the last takes off at 540ms, and none stands
    // down before 1200ms. 700ms is inside that window for all seven.
    await page.waitForTimeout(700)
    expect(await page.locator('#skillgraph .agent.is-live').count()).toBe(7)
  })

  test('every agent announces the node it is actually at', async ({ page }) => {
    await page.goto('/#skills')
    await page.locator('.sg-side.is-in').nth(1).waitFor()   // nothing tours until armed
    await page.locator('#tool-github').focus()
    await page.waitForTimeout(900)
    const tags = await page.locator('#skillgraph .agent.is-live .agent-tag').allTextContents()
    expect(new Set(tags).size).toBe(tags.length)   // no agent reused, so no mislabelling
  })

  test('the pointer is drawn at label scale, not hero scale', async ({ page }) => {
    await page.goto('/#skills')
    await page.locator('.sg-side.is-in').nth(1).waitFor()   // nothing tours until armed
    await page.locator('#tool-python').focus()
    await page.waitForTimeout(300)
    const box = await page.locator('#skillgraph .agent.is-live > svg').first().boundingBox()
    expect(box!.width).toBeLessThan(14)
    expect(box!.height).toBeLessThan(16)
  })

  // Review Focus 2 — the labels are the content; the tour is decoration.
  test('work labels stay readable while the crew is mid-tour', async ({ page }) => {
    await page.goto('/#skills')
    await page.locator('.sg-side.is-in').nth(1).waitFor()   // nothing tours until armed
    await page.locator('#tool-github').focus()
    await page.waitForTimeout(600)
    // One snapshot: the agents stand down at 1200ms, so reading them box by
    // box across awaits measures a moving target and eventually waits on one
    // that has already left.
    const hits = await page.evaluate(() => {
      const r = (e: Element) => e.getBoundingClientRect()
      const labels = [...document.querySelectorAll('#skillgraph .sg-node-label')].map(r)
      const tags = [...document.querySelectorAll('#skillgraph .agent.is-live .agent-tag')].map(r)
      const bad: string[] = []
      labels.forEach((l, i) => tags.forEach((t, k) => {
        if (t.left < l.right && t.right > l.left && t.top < l.bottom && t.bottom > l.top) {
          bad.push(`tag ${k} covers label ${i}`)
        }
      }))
      return { bad, labels: labels.length, tags: tags.length }
    })
    expect(hits.tags).toBeGreaterThan(0)   // or the check proves nothing
    expect(hits.labels).toBe(7)
    expect(hits.bad).toEqual([])
  })

  // Review Focus 4
  test('crossing the breakpoint mid-tour leaves nothing orphaned', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/#skills')
    await page.locator('.sg-side.is-in').nth(1).waitFor()   // nothing tours until armed
    await page.locator('#tool-github').focus()
    await page.setViewportSize({ width: 500, height: 900 })
    await page.waitForTimeout(400)
    await expect(page.locator('#skillgraph .agent.is-live')).toHaveCount(0)
    await expect(page.locator('#sg-wires')).toHaveCount(0)
    await page.locator('#tool-ocaml').click()
    await expect(page.locator('.sg-readout')).toContainText('Maze')
    expect(errors).toEqual([])
  })

  // Review Focus 5
  test('switching on reduced motion mid-tour stops the crew', async ({ page }) => {
    await page.goto('/#skills')
    await page.locator('.sg-side.is-in').nth(1).waitFor()   // nothing tours until armed
    await page.locator('#tool-github').focus()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForTimeout(400)
    await expect(page.locator('#skillgraph .agent.is-live')).toHaveCount(0)
    await expect(page.locator('#sg-wires .sg-wire')).toHaveCount(41)
  })
})

/** Regressions from the whole-branch review. Each reproduces a real finding. */
test.describe('review fixes', () => {
  test('clicking a work node actually takes the reader to section 01', async ({ page }) => {
    await page.goto('/#skills')
    // Scroll to the node and click it, which is what a reader does. This used
    // to wait on `.sg-side.is-in` nth(1) first — the work rail revealing
    // itself — which is a different feature with its own test ("the crew does
    // not run a tour off screen at page load"), and on a phone that rail sits
    // ~1600px below the band's top, so whether it had self-revealed by now
    // depended on how far the smooth scroll had got. Measured 2 timeouts in 3
    // runs, while the navigation under test worked 3 times out of 3.
    const node = page.locator('.sg-node[data-slug="maze"]')
    await node.scrollIntoViewIfNeeded()
    await node.click()
    await expect(page.locator('#ex-title')).toHaveText('Maze Engine')
    // ~3300px of smooth scrolling does not finish in 900ms, and a loose window
    // can be satisfied mid-flight — wait for the position to actually settle.
    await page.waitForFunction(() => {
      const w = window as unknown as { __last?: number; __still?: number }
      const y = Math.round(window.scrollY)
      w.__still = y === w.__last ? (w.__still ?? 0) + 1 : 0
      w.__last = y
      return (w.__still ?? 0) >= 3
    }, undefined, { timeout: 8000, polling: 100 })
    const gap = await page.evaluate(() => {
      const bar = document.querySelector('.topbar')!.getBoundingClientRect()
      return Math.round(document.querySelector('#work .band-index')!.getBoundingClientRect().top - bar.bottom)
    })
    expect(gap).toBeGreaterThanOrEqual(0)
  })

  test('a shared deep link lands the visitor on the work, not the hero', async ({ page }) => {
    await page.goto('/#work/maze')
    await page.waitForFunction(() =>
      document.querySelector('#work')!.getBoundingClientRect().top < 400, undefined, { timeout: 8000 })
    await expect(page.locator('#ex-title')).toHaveText('Maze Engine')
  })

  // Hiding the per-tool link line below 820px took a set of links out of the
  // tab order. Nothing it pointed at became unreachable: every project and
  // role is still a link in the work rail, and that is what this now pins.
  test('the stacked-list links are reachable by keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 500, height: 900 })
    await page.goto('/#skills')
    await page.locator('.sg-side.is-in').nth(1).waitFor()   // nothing tours until armed
    const links = page.locator('#skillgraph .sg-work .sg-node')
    await expect(links).toHaveCount(7)
    const link = links.first()
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', /#work\//)
    await expect(link).not.toHaveAttribute('tabindex', '-1')
    await link.focus()
    await expect(link).toBeFocused()
  })

  test('the crew does not run a tour off screen at page load', async ({ page }) => {
    // 'commit', not the default 'load': by the load event the mount-time tour
    // has already started, and sampling once after it can miss the whole thing.
    await page.goto('/', { waitUntil: 'commit' })
    let seen = 0
    for (let i = 0; i < 12; i++) {
      await page.waitForTimeout(100)
      seen = Math.max(seen, await page.locator('#skillgraph .agent.is-live').count())
    }
    expect(seen, 'the crew toured section 04 while the visitor was on the hero').toBe(0)
  })

  test.describe('desktop only', () => {
    test.skip(({ isMobile }) => !!isMobile, 'wire layer is above 820px only')

    test('every wire starts and ends on the dot it claims', async ({ page }) => {
      await page.goto('/#skills')
      await page.waitForTimeout(2200)   // let the reveal transition finish
      const worst = await page.evaluate(() => {
        const mid = (e: Element) => {
          const r = e.getBoundingClientRect()
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
        }
        const inside = (px: number, py: number, e: Element) => {
          const r = e.getBoundingClientRect()
          return Math.max(0, r.left - 1 - px, px - r.right - 1, r.top - 1 - py, py - r.bottom - 1)
        }
        let worstGap = 0, which = ''
        for (const w of document.querySelectorAll<SVGPathElement>('#sg-wires .sg-wire')) {
          const dot = document.querySelector(`.sg-tool[data-tool-id="${w.dataset.toolId}"] .sg-dot`)
          const node = document.querySelector(`.sg-node[data-slug="${w.dataset.slug}"] .sg-node-dot`)
          if (!dot || !node) continue
          const box = w.getBoundingClientRect()
          const a = w.getPointAtLength(0), b = w.getPointAtLength(w.getTotalLength())
          const svg = document.querySelector('#sg-wires')!.getBoundingClientRect()
          void box; void mid
          const d1 = inside(svg.left + a.x, svg.top + a.y, dot)
          const d2 = inside(svg.left + b.x, svg.top + b.y, node)
          const g = Math.max(d1, d2)
          if (g > worstGap) { worstGap = g; which = `${w.dataset.toolId}->${w.dataset.slug}` }
        }
        return { worstGap: Math.round(worstGap * 10) / 10, which }
      })
      expect(worst.worstGap, `worst wire: ${worst.which}`).toBeLessThan(2)
    })

    test('the richest node gets all its tools, with no agent hijacked mid-delivery', async ({ page }) => {
      await page.goto('/#skills')
      await page.locator('.sg-side.is-in').nth(1).waitFor()   // the crew only works once armed
      await page.locator('.sg-node[data-slug="autoboat"]').focus()
      await page.waitForTimeout(600)
      // AutoBoat has 8 tools and the crew is 7: the first agent must still be
      // delivering the first tool, not have been re-dispatched with the eighth.
      const carrying = await page.evaluate(() =>
        [...document.querySelectorAll('#skillgraph .agent.is-loaded')].map((a) => ({
          who: a.querySelector('.agent-tag')!.textContent,
          chip: a.querySelector('.agent-load')!.textContent,
        })))
      const names = carrying.map((c) => c.who)
      expect(new Set(names).size, 'an agent was re-dispatched while still carrying').toBe(names.length)
      const wiring = carrying.find((c) => c.who === 'Wiring')
      expect(wiring?.chip).toBe('Python')
    })

    test('the crew lays the wires on reveal', async ({ page }) => {
      await page.goto('/')
      await page.evaluate(() => document.getElementById('skills')!.scrollIntoView())
      let seen = 0
      for (let i = 0; i < 25; i++) {
        await page.waitForTimeout(100)
        seen = Math.max(seen, await page.locator('#skillgraph .agent.is-live').count())
        if (seen > 0) break
      }
      expect(seen, 'no agent laid the wires on reveal').toBeGreaterThan(0)
    })

    test('the crew does not land on top of itself on the richest node', async ({ page }) => {
      await page.goto('/#skills')
      await page.locator('.sg-side.is-in').nth(1).waitFor()
      await page.locator('.sg-node[data-slug="autoboat"]').focus()
      // the last of the first seven legs lands at ~1020ms; sampling earlier
      // measures agents still in transit, which legitimately cross
      await page.waitForTimeout(1150)
      const bad = await page.evaluate(() => {
        const tags = [...document.querySelectorAll('#skillgraph .agent.is-live .agent-tag')]
          .map((t) => t.getBoundingClientRect())
        const clashes: string[] = []
        for (let i = 0; i < tags.length; i++) {
          for (let j = i + 1; j < tags.length; j++) {
            const a = tags[i]!, b = tags[j]!
            if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
              clashes.push(`${i}/${j}`)
            }
          }
        }
        return { clashes, n: tags.length }
      })
      expect(bad.n).toBeGreaterThan(3)
      expect(bad.clashes, 'agent name tags printed over each other').toEqual([])
    })

    test('a selection keeps its wires lit across a trip below the breakpoint', async ({ page }) => {
      await page.goto('/#skills')
      await page.locator('.sg-side.is-in').nth(1).waitFor()
      await page.locator('#tool-ocaml').focus()
      await page.setViewportSize({ width: 500, height: 900 })
      await page.waitForTimeout(250)
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.waitForTimeout(500)
      await expect(page.locator('#sg-wires .sg-wire')).toHaveCount(41)
      await expect(page.locator('#sg-wires .sg-wire.is-lit')).toHaveCount(1)
    })
  })
})

// He reported section 04 "doesn't really show up well at all on mobile".
// Cause: the narrow rule set `flex-direction: row-reverse` with
// `justify-content: flex-start`, and in a reversed row flex-start is the
// RIGHT edge — so every tool name was pushed flush against the screen edge
// and the longer ones ran off it. Measured on a 390px viewport: names sat at
// x=388..430. "TypeScript" read as "TypeS".
test('every tool name is fully on screen and left-aligned', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the narrow layout only exists below 820px')
  await page.goto('/#skills')
  await page.waitForTimeout(800)
  const bad = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth
    const out: string[] = []
    for (const n of document.querySelectorAll<HTMLElement>('.sg-tool-name')) {
      const r = n.getBoundingClientRect()
      const row = n.closest('.sg-tool')!.getBoundingClientRect()
      if (r.right > vw) out.push(`${n.textContent} runs to ${Math.round(r.right)} past ${vw}`)
      // Left-aligned means the name starts in the first third of its row,
      // not jammed against the far edge.
      else if (r.left > row.left + row.width / 3) out.push(`${n.textContent} starts at ${Math.round(r.left - row.left)} of ${Math.round(row.width)}`)
    }
    return out
  })
  expect(bad, 'tool names off screen or right-aligned').toEqual([])
})

/**
 * "Section 04 in portrait mode specifically does not show up right."
 *
 * Nothing was overflowing and nothing was clipped — the section had simply
 * stopped being a graph. Stacked one tool per row with its work links under
 * it, the palette ran 1565px, the whole band 2628px: four screens of
 * near-identical rows, with the work rail so far below the tools that no
 * reader could hold both in mind, and the readout — the one thing that says
 * which tool goes where — another screen past that.
 *
 * Two columns put the palette on roughly one screen, and the readout is
 * pinned to the bottom of the viewport so the answer to a tap is never below
 * the fold.
 */
test.describe('section 04 on a phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'the narrow layout only exists below 820px')

  test('the whole palette is a palette, not a scroll', async ({ page }) => {
    await page.goto('/#skills')
    await page.waitForTimeout(800)
    const r = await page.evaluate(() => ({
      tools: document.querySelector('.sg-side-tools')!.getBoundingClientRect().height,
      vh: window.innerHeight,
    }))
    expect(r.tools / r.vh, 'screens of scrolling the 27 tools take').toBeLessThan(1.4)
  })

  test('the readout stays on screen while the tools are scrolled past', async ({ page }) => {
    await page.goto('/#skills')
    await page.waitForTimeout(800)
    await page.locator('#skillgraph .sg-tool').first().tap()
    await expect(page.locator('.sg-readout')).toContainText('used in')

    // Park the top of the tool rail at the top of the screen: the position a
    // reader is in when they tap something near the start of the list.
    await page.evaluate(() => {
      const t = document.querySelector('.sg-side-tools')!.getBoundingClientRect()
      window.scrollTo(0, t.top + window.scrollY - 10)
    })
    await page.waitForTimeout(300)
    const box = await page.evaluate(() => {
      const r = document.querySelector('.sg-readout')!.getBoundingClientRect()
      return { top: r.top, bottom: r.bottom, vh: window.innerHeight }
    })
    expect(box.bottom, 'the readout sits above the bottom of the screen').toBeLessThanOrEqual(box.vh + 1)
    expect(box.top, 'the readout sits below the top of the screen').toBeGreaterThan(0)
  })
})
