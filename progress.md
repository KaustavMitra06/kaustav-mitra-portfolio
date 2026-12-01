# Portfolio v3 — progress

Running ledger for the static rebuild at `Portfolio/site`.
Supersedes the decoder flythrough (`Portfolio/decoder`), which is still what is
live at decoder-one-dun.vercel.app.

**Last updated:** 2026-12-01

---

## How to run it

```bash
cd "C:\Users\kaust\OneDrive\Job\Portfolio\site"
npm run dev            # http://localhost:5173
npm run build          # tsc --noEmit && vite build
npx playwright test    # 21 specs
```

---

## Where it stands

**Committed** — branch `master`, no remote, not deployed.

| Commit | What landed |
|---|---|
| `81d8f0f` | Rebuild as a static, no-WebGL site |
| `63921c8` | Full-screen hero; work band becomes a flippable project deck |
| `58d1b97` | Project deck replaced by a project explorer |
| `c7d6c5a` | One drawing per project instead of one per category |
| `5fa0138` | Link the live ASL interpreter (signal-cb7.pages.dev) |
| `b45b761` | Link the maze walkthrough video |

**Uncommitted — in progress as of 2026-11-30 night.**
Replacing the "Team Sheet" roster with a real **experience timeline**:

- `src/experience.ts` *(new, untracked, 130 lines)* — `SPANS` + `LEADERSHIP` data,
  a 2022→2029 axis, bars positioned by percentage, durations computed from the
  dates at render time rather than written down.
- `src/sections.ts` — section 02 renamed "The Team Sheet" → "Experience";
  roster markup and its reveal swapped for `experienceMarkup()` / `mountExperience()`.
- `src/data.ts` — `Role` interface and `ROSTER` deleted (−18 lines).
- `src/styles.css` — timeline + leadership styles (+114/−0 net new).
- `tests/portfolio.spec.ts` — `.role` → `.tl-row` (6 rows → 3), plus a new
  `experience` describe block with 2 specs: concurrent roles genuinely overlap
  on the axis, and durations match `/\d+\s(yr|mo)/`.

**Point of the change:** a list flattens the one genuinely interesting fact —
two engineering roles have run *concurrently* since Oct 2024, alongside the
degree. On a shared scale the overlap is visible without claiming anything.

### Verified 2026-12-01

- `npx tsc --noEmit` — clean.
- Dev server boots in 719 ms; page loads with **zero console errors**.
- Timeline renders: 3 rows all visible, 7 year ticks, bars at
  39.3%/31.0%, 0%/70.2%, 36.9%/53.6%.
- Durations compute live — "Oct 2024 — present / 2 yrs 2 mos",
  "Jan 2022 — present / 4 yrs 11 mos", "Aug 2024 — May 2028 / 3 yrs 9 mos".
- Hero intro still completes correctly and settles on the interactive collage.
- `npx playwright test` — **28 passed, 1 skipped, 1 failed.**

### The one failing spec

`experience › concurrent roles overlap on the axis, and the open ones have no end`
— **fails on `[mobile]` (Pixel 5) only, passes on desktop.**

```
expect(deeptracer.left).toBeLessThan(autoboat.left)
Expected: < 20    Received: 20
```

**Root cause — the product is correct, the spec is wrong.** On narrow screens the
timeline deliberately degrades to a plain stacked list, because seven year ticks
in 393 px would be unreadable:

- `styles.css:534` — `@media (max-width: 820px) { .tl-axis { display: none } }`
- `styles.css:574` — `@media (max-width: 820px) { .tl-bar { left: 20px !important; right: 20px; width: auto !important } }`

So on mobile every bar is forced full-width and all three report `left: 20`.
There is no axis to overlap against. The spec asserts a desktop-only property
without scoping itself to desktop.

**Two honest fixes, pick one:**
1. Scope the spec to the desktop project and add a mobile spec asserting the
   degradation on purpose. (Recommended — the `!important` and the `display:none`
   read as deliberate.)
2. Decide mobile *should* keep proportional bars, and change the CSS instead.

---

## In flight — Experience redesign (2026-12-01)

Two complaints about the committed timeline, both fair:
1. Bar positions read as arbitrary — the axis was a strip at the top only, so there
   was nothing behind the bars to measure against.
2. Detail is always-on. He wants hover-to-expand, like the hero collage.

### Content he supplied (third person is the chosen voice)

Three things in it **correct what is currently on the page**:

| Was | Is |
|---|---|
| `B.S. Computer Science` | **B.A.** Computer Science |
| no minors | minors in **AI** and **Applied Economics & Management** |
| no result | **5th globally / 1st U.S., RoboBoat 2026** |

Plus full write-ups for AutoBoat (incl. this semester on water-gun and skee-ball
tasks with the robotics subteam), DAIS/DeepTracer, and Cornell — and **29 courses
across 5 semesters**, Fall 2024 → Fall 2026.

### Throwaway spike — three variants to compare

`site/proto/` (gitignored, NOT part of the build — `tsconfig.json` only includes
`src`, so `npm run build` never sees it). Served by the dev server:

- `/proto/a.html` — **A, in-row.** Hover expands the row in place; Cornell's
  expansion carries all 29 courses.
- `/proto/b.html` — **B, side panel.** Tight chart + one swapping panel, the hero's
  pattern. Coursework below on a ruler using the same 2022–2029 scale.
- `/proto/c.html` — **C, split out.** Chart is work-only; Education is its own
  section with degree, minors and the course grid.

Date-legibility work is shared by all three (`proto/proto.css`): year gridlines run
the **full height** of the plot, every bar carries its **own start and end date
inside the bar**, and a **TODAY line** crosses the chart at 2026-12 so "present"
means something. Row hover is translucent so the gridlines stay visible through it.

All three render with zero console errors.

**Awaiting his pick.** Nothing has been promoted into `src/` yet.

---

## Open / not done

- [ ] Pick a variant; promote it into `src/experience.ts` + `src/styles.css`.
- [ ] Resolve the failing mobile spec (see above) — needs a decision, not a patch.
- [ ] Commit the experience-timeline work (nothing is committed yet).
- [ ] Timeline rows are tall with a lot of dead space — the detail paragraph sits
      under the bar in the track column. Worth a layout pass.
- [ ] No git remote; **not deployed**. `decoder` is still what is live.
- [ ] No favicon, no OG image.
- [ ] Résumé PDF not copied across.
- [ ] Verify the LinkedIn handle ships correctly (`kaustavxmitra`).

---

## Decisions worth not re-litigating

- **No WebGL, no runtime dependencies.** The old flythrough ran at 1.4 fps under
  software rendering (4.2 fps mobile) because `useQuality()` tested whether WebGL
  *existed*, not whether it was fast. 20.9 KB JS now, vs 1.74 MB.
- **One vermillion** (`#FF3D00`) used only for interaction. `#0A0A0A` / `#FAFAFA`,
  zero border-radius, no shadows, underline CTAs.
- **Spectral italic** display face (chosen from a 12-font bar), JetBrains Mono for
  labels, Inter for body.
- Straw hat is drawn as a plain hat — **not** the trademarked Jolly Roger.
- Bowling was dropped from the hero seven at his request.
- Hero tile descriptions stay within 8 characters of each other so the note block
  never jumps. There is a test for it.
