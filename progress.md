# Portfolio v3 — progress

Running ledger for the static rebuild at `Portfolio/site`.
Supersedes the decoder flythrough (`Portfolio/decoder`).

- **Live:** https://kaustavmitra.vercel.app
- **Source:** https://github.com/KaustavMitra06/kaustav-mitra-portfolio

**Last updated:** 2026-12-02 — merged to `master`, published, deployed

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

Branch **`experience-education-split`**, 9 commits off `master` @ `b45b761`.
Not merged, no remote, not deployed.

The Experience section was rebuilt and Education split out of it. Design and plan
are committed under `docs/superpowers/`.

| Commit | What landed |
|---|---|
| `84cfc29` | baseline — carried the uncommitted 2026-11-30 timeline onto the branch |
| `f47a735` | `src/axis.ts` — one shared 2022–2029 scale, no date library |
| `4ef8345` | `src/career.ts` — content, third person, corrected facts |
| `93e7dc9` | self-describing dates: full-height gridlines, dates inside each bar, a TODAY line |
| `b60e1b3` | hover-to-expand, sticky, reusing the hero's pattern |
| `0d40646` | Education as section 03, with all 28 courses; nav and renumbering |
| `7f28884` | the chart rotates to vertical on phones instead of flattening |
| `3d22115` | calm mode; prototypes deleted |
| `e6f03f2` | fixes from the whole-branch review |
| `f469a99` | section 04 rebuild — corrected tech data, canonical vocabulary, dead `showcase.ts` retired |
| `a40f155` | `src/tools.ts` — the vocabulary and the tool/work join |
| `daa152e` | crew agents gain `tint`, `load`, `at(x,y,ms)` |
| `17c0ff5` | section 01 deep-linkable by slug (`#work/<slug>`) |
| `2469ad0` | section 04 becomes a graph: label layer and sub-820px reflow |
| `c69dde8` | the 41 wires, drawn and lit |
| `391aa7e` | the crew works the graph in both directions |
| `8a78915` | fixes from the whole-branch review — 2 Critical, 6 Important |
| `7ec78ea` | the reverse tour no longer lands the crew on top of itself |
| `1397e01` | section 05 — the portrait, the résumé PDF, and the facts the card prints |
| `bff1546` | section 05 becomes a portrait card led by one email address |
| `57265fd` | copy the address, with a fallback for no clipboard API |
| `4eb7b80` | the crew assembles the contact card |

**Verified:** `tsc` clean · Playwright **147 passed / 25 skipped / 0 failed** ·
build 57.9 kB JS (20.7 kB gzipped).

### Section 04: what it is now

Twenty-one tag chips became **27 tools wired to 7 pieces of work, 41 wires** —
every count derived in `src/tools.ts` from `PROJECT_ENTRIES` and `ROLES`, never
typed. A tool with no evidence gets no row; that rule is a test, not a comment.

Two layers: HTML owns the labels, counts and links at fixed px; an SVG layer
behind it owns only the wires and is torn down below 820px, where the same DOM
reflows to a stacked list. Seven agents — one per work node, so none is reused
mid-tour — haul each tool's chip along its own wire in parallel.

### Facts this corrected, again

| Was | Is |
|---|---|
| Vite listed as a skill on the work | Vite is only this site — **no wires**, so no row |
| `'RAG'` in projects.ts, `'RAG / LLMs'` in data.ts | one canonical spelling, enforced by test |
| 21 skills, 9 of them unevidenced | 27 tools, every one wired to real work |
| `showcase.ts` + `PROJECTS` | deleted — imported by nothing, rendered nowhere, third vocabulary |

A pre-existing mobile bug went with it: the topbar wraps to two rows on narrow
screens and nothing set `scroll-margin-top`, so a nav click parked each band's
index number 21px behind the sticky header.

### Facts this corrected on the live page

| Was | Is |
|---|---|
| B.S. Computer Science | **B.A.** Computer Science |
| no minors | minors in **AI** and **Applied Economics & Management** |
| no result | **5th globally / 1st U.S., RoboBoat 2026** |

Course count is **28**, not the 29 the design first claimed — recounted from his
own list (7+4+5+7+5).

### Section 05: what it is now

Three link cards whose only interaction was a background change, plus a footer —
the one band the crew never touched, on a page whose whole motif is agents
building things in front of you, and the band that decides whether anyone
actually makes contact.

It is now a card: his face (the page had never shown it), the availability claim
as a live status row rather than grey body text, one large address with a copy
button, three facts including the clock where he is, the four things he is
looking for, and four CTAs led by Email and Résumé. Seven agents assemble it on
reveal — the payoff for the footer's "built from black by seven agents", which
until now was an unearned claim.

Two rules hold the section together, and both have tests:

- **The address is never gated.** It is in the markup and clickable in the first
  frame, before any agent arrives and whether or not the crew ever runs.
- **Nothing on the card is a fact that is not in `ME`.** "Replies within a day"
  was written for the prototype, he never said it, and it is cut.

### What the second review caught

A fresh reviewer graded the section 04 branch and found **two Criticals that a
green suite had not noticed**, both because the tests asserted the wrong thing:

- **A work node did not navigate.** `#work/<slug>` is not an element id, so the
  browser scrolled nowhere and nothing else did — measured at **-3348px**. The
  spec calls this cross-link "the half of the request a prettier list would
  miss". The test asserted only the URL and the title, both true without any
  navigation.
- **Every wire was drawn 14px low.** `.sg-side` reveals from `translateY(14px)`
  and the wires were measured pre-reveal; a transform does not change layout
  size, so the `ResizeObserver` never corrected it. Row pitch is ~24px, so each
  wire left from past halfway to the *next* tool's row. The test asserted only
  that `d` *changed* after a resize, never that it was right.

Plus six Importants, including an agent hijacked mid-delivery on the only node
with more tools than there are agents, and 27 visible-but-unfocusable links
below 820px.

**Lesson worth keeping, again:** a test that asserts a value *changed* is not a
test that it is *correct*, and a test written before the feature exists can
pass vacuously forever. Assert the end state, and assert the test found
something to measure.

### What the first review caught, and what it says about the tests

A fresh reviewer graded the branch "not ready to merge" on two Criticals, both on
the phone path, both invisible to a green suite:

- **Tap never opened a role.** Touch fires `pointerdown → focus → click`; the focus
  listener opened the row and the click handler closed it again. The mobile specs
  used `hover()`, which emits a synthetic mouse move and never a touch.
- **Calm mode printed both write-ups on top of each other** — the two details shared
  one grid cell. The reduced-motion spec asserted height > 0, which is true whether
  they stack or overlap.

Plus three Importants: the head clipped its own duration line at 320/360 px,
a collapsed detail stayed fully readable to screen readers, and `pct()` did not
clamp past `AXIS_TO`. All five fixed with a test proven RED first.

**Lesson worth keeping:** presence assertions and `hover()` do not test a phone.
Test taps, and test legibility, not just existence.

---

## Open / not done

- [x] ~~Merge the branch~~ — merged into `master` 2026-12-02 (fast-forward, 33 commits,
      193 tests green on the merged result). `experience-education-split` deleted.
- [ ] **The page still scrolls sideways ~34px on a phone at section 01.** Found by
      the section 05 reviewer, but the cause is an `.explorer` agent's name tag in
      `src/explorer.ts`, not section 05 — whose band now carries `overflow: clip`.
      `portfolio.spec.ts:113` misses it because it samples `scrollWidth` once at a
      fixed 2200 ms, before the 2.1–2.9 s peak when agents retreat to
      `host.width + 50`. Sampling repeatedly would catch it. **Wants its own task.**
- [ ] Section 05 minors: `"ET"` is a hard-coded literal; the clock's first tick is
      up to 59 s late and the interval is never cleared; the `resume`-unset branch
      of `contactMarkup()` is untested.
- [ ] Supply a real club/school name for the soccer leadership entry (currently the
      placeholder "Club Soccer"); nothing was invented.
- [ ] Titles for the 8 courses given as codes only (ASIAN 2211, INFO 1260, PE 1300,
      MUSIC 1101, NS 2470, ASIAN 4377, ASTRO 2201, INFO 4505).
- [ ] 9 deferred minors from the review — see the commit message on `e6f03f2` and
      the review notes; none are user-visible defects.
- [ ] No git remote; **not deployed**. `decoder` is still what is live.
- [ ] No favicon, no OG image. (The résumé PDF now ships — `public/kaustav-mitra-resume.pdf`.)
- [ ] The résumé he supplied carries his home town and phone number; the card
      does not, but anyone who downloads it gets both. **His call.**
- [ ] On the reverse tour an agent's chip and its neighbour's name tag still
      graze; tags are readable, one chip is partly covered.
- [ ] `.sg-note` prepends a derived clause to the copy the design pinned
      exactly — wants his sign-off.
- [ ] Dead CSS rule `.sg-stage > svg` (no `.sg-stage` exists).
- [ ] A re-dispatched agent glides in from its last landing spot (missing
      `ms = 0` on the first `at()`).
- [ ] Nine new tech marks were drawn by hand (TensorFlow, Tailwind, Docker,
      Vercel, Angular, Java, C, C#, GitHub Actions) — worth a look before ship.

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
