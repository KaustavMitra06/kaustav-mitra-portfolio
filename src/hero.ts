import { CHATTER, ME, THINGS } from './data'
import { iconSvg } from './icons'
import { createAgents, createMarquee, facePoint, huddlePoint } from './crew'
import {
  clamp, coarsePointer, easeInOut, easeOut, isStill,
  lerp, onStillChange, rectIn,
} from './motion'

/**
 * The hero.
 *
 * Opens on pure black. The crew fades in, huddles and argues about the layout,
 * then scatters and snaps seven tiles into an interlocking collage while the
 * lamp warms the room. They set the type, gather in the middle of the screen to
 * make a face, and leave. After that the collage is the visitor's: touching a
 * tile expands it while every other tile gives up space to make room.
 */

const BEATS = {
  arrive: 260, huddle: 660, breakUp: 2000,
  lampFrom: 2050, lampTo: 4300,
  place: 2350, step: 225,
  type: 4400, smile: 5250, hold: 6150, exit: 6750, end: 7550,
} as const

/** Each agent flies at its own speed, so all seven are in the air together. */
const SPEEDS = [960, 1160, 840, 1300, 1040, 900, 1220]

export function mountHero(root: HTMLElement): void {
  const N = THINGS.length

  root.innerHTML = `
    <div class="hero-lamp" aria-hidden="true"></div>
    <div class="hero-grid">
      <div class="hero-type">
        <p class="eyebrow wipe">${ME.eyebrow}</p>
        <h2 class="display wipe">${ME.headline[0]} <span class="display-quiet">${ME.headline[1]}</span> ${ME.headline[2]}</h2>
        <div class="hero-note" id="hero-note" aria-live="polite"></div>
        <div class="hero-cta">
          <a class="cta" href="mailto:${ME.email}">Let’s Talk</a>
          <a class="cta cta-quiet" href="${ME.github}" target="_blank" rel="noopener">See the Work</a>
        </div>
      </div>
      <div class="collage" id="collage" role="group" aria-label="Things I love"></div>
    </div>
    <div class="hero-face-scrim" aria-hidden="true"></div>
    <div class="hero-controls">
      <span class="hero-phase" id="hero-phase">Dark</span>
      <button class="chip" id="hero-skip">Skip Intro</button>
      <button class="chip" id="hero-replay">Replay</button>
      <a class="hero-scroll" href="#work">Scroll
        <svg viewBox="0 0 24 24" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M6 13l6 6 6-6"/></svg>
      </a>
    </div>`

  const collage = root.querySelector<HTMLElement>('#collage')!
  const lamp = root.querySelector<HTMLElement>('.hero-lamp')!
  const scrim = root.querySelector<HTMLElement>('.hero-face-scrim')!
  const note = root.querySelector<HTMLElement>('#hero-note')!
  const phaseEl = root.querySelector<HTMLElement>('#hero-phase')!
  const wipes = [...root.querySelectorAll<HTMLElement>('.wipe')]
  const skipBtn = root.querySelector<HTMLButtonElement>('#hero-skip')!
  const replayBtn = root.querySelector<HTMLButtonElement>('#hero-replay')!

  // ── the tiles ────────────────────────────────────────────────────────────
  const tiles = THINGS.map((thing, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'tile'
    b.style.gridArea = thing.area.join('/')
    b.setAttribute('aria-label', thing.label)
    b.setAttribute('aria-pressed', 'false')
    b.innerHTML = `${iconSvg(thing.icon)}<span class="tile-label">${thing.label}</span>`
    const activate = () => { handOver(); select(i) }
    b.addEventListener('pointerenter', activate)
    b.addEventListener('focus', activate)
    b.addEventListener('click', activate)
    collage.appendChild(b)
    return b
  })

  // ── the reflow ───────────────────────────────────────────────────────────
  // On touch a tap shrinks the other tiles, so the expansion is gentler there,
  // keeping every inactive tile at or above the 44px minimum target.
  const BIG = coarsePointer.matches ? 1.18 : 1.7
  const SMALL = coarsePointer.matches ? 0.97 : 0.78
  let active = -1

  function templateFor(i: number) {
    if (i < 0) {
      const even = Array(6).fill('1fr').join(' ')
      return { cols: even, rows: even }
    }
    const [r1, c1, r2, c2] = THINGS[i]!.area
    const cols: string[] = []
    const rows: string[] = []
    for (let n = 1; n <= 6; n++) {
      cols.push(n >= c1 && n < c2 ? `${BIG}fr` : `${SMALL}fr`)
      rows.push(n >= r1 && n < r2 ? `${BIG}fr` : `${SMALL}fr`)
    }
    return { cols: cols.join(' '), rows: rows.join(' ') }
  }

  let noteTimer = 0
  /** The selection is sticky: it stays until another tile is touched. */
  function select(i: number) {
    if (i === active) return
    active = i
    const t = templateFor(i)
    collage.style.gridTemplateColumns = t.cols
    collage.style.gridTemplateRows = t.rows
    tiles.forEach((el, j) => {
      el.classList.toggle('is-on', j === i)
      el.setAttribute('aria-pressed', String(j === i))
    })
    if (i < 0) return
    const thing = THINGS[i]!
    note.classList.remove('is-in')
    clearTimeout(noteTimer)
    noteTimer = window.setTimeout(() => {
      note.innerHTML = `<p class="hero-note-label">${thing.label}</p><p class="hero-note-text">${thing.note}</p>`
      note.classList.add('is-in')
    }, isStill() ? 0 : 170)
  }

  // ── the crew ─────────────────────────────────────────────────────────────
  const agents = createAgents(root, THINGS.map((t) => ({ name: t.agent, color: t.color, cargo: t.icon })))
  const marquee = createMarquee(root)
  const wires = THINGS.map(() => {
    const w = document.createElement('div')
    w.className = 'wire'
    w.setAttribute('aria-hidden', 'true')
    root.appendChild(w)
    return w
  })

  const centreOfCollage = () => {
    const r = rectIn(collage, root)
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 }
  }
  const centreOfStage = () => {
    const r = root.getBoundingClientRect()
    return { x: r.width / 2, y: r.height * 0.46 }
  }
  const tileCentre = (i: number) => {
    const r = rectIn(tiles[i]!, root)
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 }
  }
  const landsAt = (i: number) => BEATS.place + i * BEATS.step

  function agentPosition(i: number, t: number): { x: number; y: number } | null {
    if (t < BEATS.arrive + i * 105) return null
    const cc = centreOfCollage()
    const box = rectIn(collage, root)
    const radius = Math.min(box.w, box.h) * 0.17
    if (t < BEATS.breakUp) return huddlePoint(i, N, t, cc, radius)

    const from = huddlePoint(i, N, BEATS.breakUp, cc, radius)
    const to = tileCentre(i)
    const land = landsAt(i)
    const depart = Math.max(BEATS.breakUp, land - (SPEEDS[i] ?? 1000))
    if (t < land) {
      const u = easeInOut(clamp((t - depart) / Math.max(180, land - depart), 0, 1))
      return { x: lerp(from.x, to.x, u), y: lerp(from.y, to.y, u) }
    }
    if (t < land + 240) return to

    const stage = root.getBoundingClientRect()
    const angle = (i / N) * Math.PI * 2 - 0.6
    const edge = {
      x: cc.x + Math.cos(angle) * stage.width * 0.56,
      y: cc.y + Math.sin(angle) * stage.height * 0.68,
    }
    if (t < BEATS.smile) {
      const u = easeOut(clamp((t - (land + 240)) / 780, 0, 1))
      return { x: lerp(to.x, edge.x, u), y: lerp(to.y, edge.y, u) }
    }

    const fc = centreOfStage()
    const face = facePoint(i, fc, Math.min(stage.width, stage.height) * 0.20)
    if (t < BEATS.exit) {
      const u = easeInOut(clamp((t - BEATS.smile) / 760, 0, 1))
      return { x: lerp(edge.x, face.x, u), y: lerp(edge.y, face.y, u) }
    }
    // Scatter: eased IN, so they hold the face a beat and then bolt outward.
    const u = Math.pow(clamp((t - BEATS.exit) / (BEATS.end - BEATS.exit), 0, 1), 2.1)
    const away = Math.atan2((face.y - fc.y) || (i % 2 ? 1 : -1), (face.x - fc.x) || 0.001)
    const out = { x: face.x + Math.cos(away) * stage.width * 1.3, y: face.y + Math.sin(away) * stage.height * 1.3 }
    return { x: lerp(face.x, out.x, u), y: lerp(face.y, out.y, u) }
  }

  // ── the clock ────────────────────────────────────────────────────────────
  let t = 0
  let last = 0
  let playing = false
  let done = false
  const fired = new Set<string>()
  const once = (key: string, fn: () => void) => { if (!fired.has(key)) { fired.add(key); fn() } }

  function tick(now: number) {
    if (playing && last) t += Math.min(60, now - last)
    last = now
    if (t >= BEATS.end) { finish(); return }

    phaseEl.textContent =
      t < BEATS.arrive ? 'Dark' : t < BEATS.huddle ? 'Arriving' : t < BEATS.breakUp ? 'Deliberating'
      : t < BEATS.type ? 'Snapping' : t < BEATS.smile ? 'Typesetting'
      : t < BEATS.exit ? 'Pleased With It' : 'Leaving'

    if (t >= BEATS.lampFrom) {
      once('warm', () => root.classList.add('is-warm'))
      lamp.style.opacity = clamp((t - BEATS.lampFrom) / (BEATS.lampTo - BEATS.lampFrom), 0, 1).toFixed(3)
    }

    const points: ({ x: number; y: number } | null)[] = []
    agents.forEach((agent, i) => {
      const p = agentPosition(i, t)
      points.push(p)
      if (!p) { agent.show(false); return }
      agent.show(true)
      agent.at(p.x, p.y)
      agent.haul(t > BEATS.breakUp - 150 && t < landsAt(i) + 40)
      const party = t >= BEATS.smile - 120 && t < BEATS.exit + 200
      agent.party(party)
      if (party) {
        const bob = t > BEATS.hold - 260 && t < BEATS.hold + 360
          ? Math.sin(((t - (BEATS.hold - 260)) / 620) * Math.PI) * 0.28 : 0
        agent.dot.style.transform = `scale(${(1 + bob).toFixed(3)})`
      } else agent.dot.style.transform = ''
      const slot = BEATS.huddle + i * 165
      agent.say(t > slot && t < slot + 960 ? (CHATTER[i] ?? null) : null)
    })

    const huddling = t > BEATS.arrive + 170 && t < BEATS.breakUp + 100
    wires.forEach((w, i) => {
      const a = points[i]
      const b = points[(i + 1) % N]
      if (!huddling || !a || !b) { w.classList.remove('is-on'); return }
      const dx = b.x - a.x
      const dy = b.y - a.y
      w.style.left = `${a.x}px`
      w.style.top = `${a.y}px`
      w.style.width = `${Math.hypot(dx, dy)}px`
      w.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`
      w.style.background = THINGS[i]!.color
      w.classList.add('is-on')
    })

    THINGS.forEach((thing, i) => {
      if (t >= landsAt(i)) once(`tile${i}`, () => {
        marquee.snapTo(tiles[i]!, thing.color)
        tiles[i]!.classList.add('is-in')
        setTimeout(() => marquee.hide(), 300)
      })
    })

    if (t >= BEATS.type) once('type', () => {
      setTimeout(() => wipes[0]?.classList.add('is-in'), 120)
      setTimeout(() => wipes[1]?.classList.add('is-in'), 250)
    })
    // The grid goes quiet for the celebration, then the first note arrives.
    if (t >= BEATS.smile) once('calm', () => { select(-1); scrim.classList.add('is-on') })
    if (t >= BEATS.exit) once('note', () => { scrim.classList.remove('is-on'); select(2) })

    raf = requestAnimationFrame(tick)
  }

  let raf = 0

  function reset() {
    t = 0; done = false; fired.clear()
    root.classList.remove('is-warm')
    lamp.style.opacity = '0'
    wipes.forEach((w) => w.classList.remove('is-in'))
    tiles.forEach((el) => { el.classList.remove('is-in', 'is-on'); el.setAttribute('aria-pressed', 'false') })
    note.classList.remove('is-in'); note.innerHTML = ''
    active = -1
    const flat = templateFor(-1)
    collage.style.gridTemplateColumns = flat.cols
    collage.style.gridTemplateRows = flat.rows
    agents.forEach((a) => { a.show(false); a.haul(false); a.party(false); a.say(null); a.dot.style.transform = '' })
    wires.forEach((w) => w.classList.remove('is-on'))
    marquee.hide(); scrim.classList.remove('is-on')
    phaseEl.textContent = 'Dark'
  }

  function finish() {
    done = true; playing = false
    if (raf) { cancelAnimationFrame(raf); raf = 0 }
    root.classList.add('is-warm')
    lamp.style.opacity = '1'
    wipes.forEach((w) => w.classList.add('is-in'))
    tiles.forEach((el) => el.classList.add('is-in'))
    agents.forEach((a) => { a.show(false); a.haul(false); a.party(false); a.say(null); a.dot.style.transform = '' })
    wires.forEach((w) => w.classList.remove('is-on'))
    marquee.hide(); scrim.classList.remove('is-on')
    if (active < 0) select(2)
    phaseEl.textContent = 'Yours'
    root.classList.add('is-done')
  }

  /** Any real interaction ends the script immediately; it never fights the visitor. */
  function handOver() { if (!done) finish() }

  function begin() {
    if (isStill()) { finish(); return }
    reset()
    playing = true
    last = 0
    root.classList.remove('is-done')
    if (!raf) raf = requestAnimationFrame(tick)
  }

  skipBtn.addEventListener('click', finish)
  replayBtn.addEventListener('click', begin)
  addEventListener('resize', () => { if (done) finish() }, { passive: true })
  onStillChange((v) => { if (v) finish() })

  if (isStill()) { finish(); return }
  document.fonts.ready.then(() => {
    // Scrolling away mid-build must never leave a tile stranded at opacity 0.
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting && !done) finish()
      }
    }, { threshold: 0.2 })
    io.observe(root)
    begin()
  })
}
