# Section 04 — "What He Works With" as a wired graph

**Status:** design, awaiting approval
**Date:** 2026-12-01
**Supersedes:** the `SKILLS` tag grid in `src/sections.ts` (lines 26–31)

---

## Intent

Section 04 is currently four headings and twenty-one `<li>` chips. It is a list
of nouns. It asserts that Kaustav works with Python and asks the reader to take
it on faith, while section 01 — three screens up — already contains the
evidence and never says so.

His complaint was precise: *"very basic like a bullet point list seriously? Can
we do something more interactive and maybe somehow it shows up in also the
projects that I've done."*

So the section stops claiming and starts showing. Every tool is drawn wired to
the work that used it. A tool with no wire has no row. The reader can go either
direction: pick a tool and watch where it was used, or pick a project and watch
its stack get fetched.

**Why now:** the branch already rebuilt Experience and Education around real
data on a real scale. Section 04 is the last band still running on assertion,
and it is the one a recruiter scans first.

---

## Goals

1. **Every tool is evidenced.** A row exists only if at least one project or
   role actually used it. The count beside each tool is derived, never typed.
2. **Bidirectional.** Tool → work, and work → tool, from the same graph.
3. **Cross-linked to section 01.** This is the half of the request a prettier
   list would miss. Each work node is a link to its Selected Work card (or, for
   DeepTracer, its Experience row).
4. **The crew does the work.** The agent motif in `src/crew.ts` already carries
   the page's one running joke. Here it earns its keep: the agents lay the
   wires on reveal, then run the tours.
5. **Honest about gaps**, in both directions — see Constraints.

## Non-goals

- Proficiency levels, year counts, star ratings, percentage bars. He never
  claimed them and they cannot be sourced.
- A search box or free-text filter. 27 rows fit on one screen; search would be
  furniture.
- Logos. Zero-dependency means no icon CDN, and 27 hand-drawn SVGs is a
  different project. Type and colour carry the grouping.

## Anti-goals

*Things that would make this a failure even if it technically works.*

- **A wire that cannot be defended.** If a visitor asks "where did he use
  Vite?" and the honest answer is "he didn't, not on these", the graph has
  made him a liar. This is the whole reason the section is being rebuilt.
- **Illegible under the animation.** Seven agent name-tags landing on seven
  project names made the project names unreadable in the prototype. The tours
  are decoration; the labels are the content. Content wins.
- **A tour that outlasts the reader's patience.** A single agent walking
  GitHub's seven destinations took over two seconds. Fixed by dispatching one
  agent per wire, in parallel.
- **Dependencies.** Zero runtime dependencies is the defining property of the
  v3 build (1.74 MB → 20.9 KB). No graph library.

---

## Constraints

- **Vite 6 + TypeScript 5.7, zero runtime dependencies.** Hand-built SVG.
- **Design tokens unchanged:** `--bg #0A0A0A`, `--fg #FAFAFA`, `--muted
  #737373`, `--accent #FF3D00`, `--line #262626`. Zero border-radius, no
  shadows. British spelling. Vermillion is reserved for interaction.
- **Group colours come from the existing THINGS palette**, so section 04
  introduces no new colour: Languages `#9AE6B4`, Machine Learning `#6AA8FF`,
  Web `#FFB300`, Platform `#FF6F91`. **There is no ungrouped state** — the
  build-time assertion below makes an ungrouped tool a build failure, so the
  `--faint` fallback the prototype carried is deliberately gone.
- **`prefers-reduced-motion`:** no flight, no wire-drawing. Wires render drawn,
  hover lights them instantly, no agents. The graph is fully usable.
- **Keyboard:** every tool and work node is focusable and fires the same tour
  on focus as on hover. This is how the section is read without a mouse.
- **`pointermove`, never `pointerover`.** A scroll that slides a row under a
  stationary cursor fires `pointerover` and steals the selection. This bug has
  now bitten this codebase twice — once in the experience chart, once in this
  prototype. It is a standing rule, not a detail.

### Content integrity

Nothing in this graph may be inferred. Each wire traces to one of: a `tech`
array in `src/projects.ts`, a role write-up in `src/career.ts`, or something
Kaustav stated directly in conversation (recorded below under Data changes).

Two gaps were found by computing the overlap, and both are reported rather
than papered over:

- **9 of the 21 listed skills had no project evidence.** Resolved by sourcing
  the missing facts from him (below), not by guessing. What remained unsourced
  came out.
- **5 tools the projects demonstrably use were missing from the skills list** —
  IndexedDB, OAuth, Recharts, SVD, ROS. The list was the incomplete document,
  not the projects.

**Vite is the worked example of the rule.** It is in the CLAUDE.md skills line
and he initially placed it on Spotify and the ASL frontend. Both are Next.js
apps, which ship their own bundler, so the claim was queried. He confirmed:
*"yeah pull the vite wires, it's just this site."* Vite now has zero wires and
therefore no row. It is not deleted from his skill set — it moves to a single
line of copy about what the page you are reading is built with, which is true
and checkable.

---

## Approaches

Six were prototyped as clickable pages under
`.superpowers/brainstorm/2911-1796155975/content/`. Three were agent-driven at
his explicit request: *"I want something that's interactive and leans into the
agents theme as well."*

| | Approach | Why not |
|---|---|---|
| A | **Proof grid** — tool rows, project columns, a mark in each cell | Reads as a spreadsheet. Truthful, zero delight, and 27×7 cells is a lot of empty space. |
| B | **Filter** — click a tool, section 01 filters to matching projects | The interaction happens three screens away from the click. Easy to miss entirely. |
| C | **Matrix** — heat-style cells weighted by depth of use | Weighting requires proficiency data that does not exist. Fails content integrity. |
| D | **Standup board** — agents carry tool cards to project columns | Charming but has no structure of its own: it is motion over an implicit grid, so nothing is readable once the agents stop. |
| E | **Toolbench** — agents pick tools off a rack per project | One direction only (work → tool), and the rack ordering carries no meaning. |
| **F** | **Wired graph** — tools left, work right, a drawn wire per real use | **Chosen.** |

**Chosen: F, with D folded into it.** His words: *"I like F but if there was
some way to incorporate D in there somehow that would be cool."*

F supplies the structure — a persistent, readable graph where the wires are the
evidence and the counts are derived. D supplies the life: the crew does not just
draw the graph on reveal, they *work* it. Hovering a tool dispatches one agent
per wire, each physically hauling that tool's chip along its wire to a project
and setting it down. D's charm, on F's bones.

Verified in the prototype with Playwright: 27 tools, 41 wires, seven agents
live simultaneously, no console errors, last tool row at y=805 inside the 850
canvas.

---

## The design

### Shape

**Two layers, not one canvas.** An HTML layer owns every label, count and
link; an SVG layer behind it owns only the wires. The labels are real HTML at
fixed `px`, so they do not scale down with a `viewBox` and the work nodes are
genuine focusable `<a>` elements. The SVG is decoration: it carries no text and
no semantics. The geometry numbers below are the coordinates the wire layer is
drawn against, read from the HTML layer's laid-out positions at mount — they are
indicative targets, not a fixed canvas.

This is what makes the rest fall out cheaply: one DOM for both viewports, one
readout, one set of links for the test suite and for a screen reader, and no
text that shrinks below legibility just above the breakpoint.

```
the tools · 27                              the work · 7
  LANGUAGES
        Python ●──────┐
    TypeScript ●──┐   ├──────────────● ASL Interpreter + Avatar
          Java ●  │   │              ● Buzzer
  MACHINE LEARNING    └──────────────● FloraSense
       PyTorch ●──────┘              ● Spotify Visualizer
           ...                       ● Cornell AutoBoat
                                     ● Maze Engine
                                     ● UW DAIS · DeepTracer

      ┌──────────────────────────────────────────────────┐
      │ TOOL · USED IN  Python                           │
      │ ASL · FloraSense · AutoBoat · DeepTracer         │
      └──────────────────────────────────────────────────┘
```

**The node set is exactly seven: the six `PROJECT_ENTRIES` plus the
`deeptracer` role.** `Cornell AutoBoat` exists in both `projects.ts` and
`career.ts`; it is **one node**, sourced from the project entry, kind PROJECT,
clicking through to its Selected Work card where its detail actually lives. The
`autoboat` role therefore needs no `tech` array — only `deeptracer` does, since
it is the one role with no card of its own. Building the node set as "all
projects plus all roles" yields 8 nodes and 48 wires, inflates every AutoBoat
tool's count by one, and breaks the crew-is-seven guarantee. The verified counts
below (27 tools, 41 wires) hold only for the seven above.

Left rail at x=268, right rail at x=574. Tool rows start at y=44, 29px apart,
in group order. Group labels sit beside their rows on the far left, in the
left margin — they do not consume a row slot, which is what keeps 27 rows plus
the readout inside the canvas. Work nodes start at y=92, 108px apart. A readout strip under the graph names the current selection
in words — it is the accessible equivalent of the lit wires, and the reason the
agents do not need to speak.

Each tool row carries its name, its derived use-count, and a group-coloured
square at the rail. Each work node carries its title and its kind (PROJECT or
ROLE).

### Behaviour

**On reveal.** The crew flies in and lays the 41 wires, each wire drawn with
`stroke-dasharray`/`stroke-dashoffset` advanced in step with an agent flying
along the path via `getPointAtLength`. This is the existing `assemble()`
vocabulary from `crew.ts`, pointed at a new target.

**Hover or focus a tool.** Its wires light in the group colour. One agent per
wire, dispatched together on a 90ms stagger — not one agent touring in
sequence, which took over two seconds for GitHub's seven destinations. Each
agent carries the tool's chip (`.agent-cargo`) along its wire, lands *short* of
the node, sets the chip down, and leaves. Landing short is load-bearing: the
agent's name tag is ~45px wide and extends right, exactly over the project name.

**Hover or focus a work node.** The reverse: an agent per tool fetches each
chip from the left rail to the node, stacking landing offsets so the name tags
never pile onto the title.

**Click.** Navigates: a project node to its Selected Work card in section 01,
the DeepTracer node to its Experience row in section 02. This is the cross-link
that was half the original request.

Section 01 is not a set of cards — `explorer.ts` is a single-pane carousel whose
`show(i)` is closure-private, with no per-project anchor. So the mechanism is
pinned here: **give each project a real URL hash and teach `explorer.ts` to
honour it** on load and on `hashchange`. The work node is then a true `<a
href="#work/buzzer">`, it survives a reload, and it is shareable — which a
JavaScript call into an exported `show()` would not be. Scrolling to `#work` and
leaving whatever project was already showing is explicitly rejected: it looks
like the feature works while quietly dropping it.

This makes `slug` URL-visible rather than an internal join key, and it is the
largest change this design asks for outside section 04.

**The crew is seven.** Not a number chosen for flavour: it is one agent per work
node, which guarantees no agent is reused mid-tour. With four agents and seven
wires the prototype reused agents 0–2, and an agent sitting at AutoBoat
displayed "ASL Interpreter + Avatar" — a visible lie about the data. Seven also
matches the hero's seven agents and the footer's "Built from black by seven
agents."

Each work node therefore needs a **short label** as a data field, for the agent
name tag and the readout — the tag is ~45px and "ASL Interpreter + Avatar" does
not fit. `ASL`, `Buzzer`, `FloraSense`, `Spotify`, `AutoBoat`, `Maze`,
`DeepTracer`. The crew's seven colours come from `THINGS`, which supplies exactly
seven.

### Mobile, below 820px

The two-rail graph does not survive a phone, and rotating it the way the
experience chart does would make 41 wires worse rather than better. Below 820px
the HTML layer reflows to a stacked list — one block per group, each tool a
row with its projects named beneath it as links — and the SVG wire layer is
simply not rendered. Same DOM, same links, same readout; the wires were the only
part that needed the width. One short agent delivery per group on reveal, not 40.

Because the wire layer is decoration, this is a CSS reflow plus one guard on the
wire mount, not a second markup. Nothing is rendered twice and hidden, so a
screen reader meets 27 tools once and the suite has one set of selectors. The
breakpoint is observed live, so a rotated tablet or a dragged window lands on the
right representation.

---

## Data changes

The graph is a join over existing data, so the data has to carry the facts.
Each line below is sourced; nothing is inferred.

### One canonical vocabulary (blocking)

The graph joins tools by string, and the two existing sources disagree:
`src/data.ts` says `'RAG / LLMs'`, `src/projects.ts` says `'RAG'`.
**Decided: `'RAG / LLMs'` everywhere** — his call, and it is the spelling a
reader sees. One spelling per tool across `projects.ts`, `career.ts` and the
skills groups.

A build-time assertion fails the build if any `tech` string has no group entry.
It needs **no exemptions**, because the only other place a conflicting
vocabulary lives is dead code (below).

Verified in the browser at 1440/900/390px: section 01's stack row absorbs the
longer label without wrapping or overflowing, so the rename costs no layout.
No test asserts on tag text — the character-count rule recorded in
`progress.md` is on hero tile *descriptions*, not tags.

**Dead code found while scoping this.** `src/showcase.ts` is imported by nothing,
and `PROJECTS` in `src/data.ts` is imported only by `showcase.ts`. Both were
superseded by `explorer.ts` and `PROJECT_ENTRIES` and neither renders. That
matters here for two reasons: `PROJECTS[].tags` is a stale second copy of
project tech using a *third* vocabulary (`'Transformers'`, `'Workers'`,
`'TF-IDF'`, `'RAG'`), and a builder told to make the vocabulary canonical will
find it and have to guess whether it counts. Recommendation: delete
`showcase.ts` and `PROJECTS` as part of this change — it is a small deletion
that removes the ambiguity rather than documenting around it. If they are kept,
the assertion must explicitly skip them and the doc is lying about
"everywhere".

**`techMark()` must be normalised in the same change.** It keys on
`name.toLowerCase()` against 16 `MARKS` entries, and `rag` is one of them — so
renaming `'RAG'` to `'RAG / LLMs'` silently drops the only mark FloraSense's
retrieval chip currently gets. Map canonical names to mark keys rather than
relying on the display string.

### One array, not two (decided)

`tech` stays the **single source of truth** — the graph and section 01's visible
stack chips read the same array, so they cannot drift. Two consequences, both
accepted deliberately:

- **Universals are filtered from the chip display, not from the data.** `GitHub`
  is on all seven nodes, so as a chip it differentiates nothing and would just
  add a seventh identical row to every card. It still draws its seven wires in
  the graph, where "on everything" is exactly the useful fact. The filter lives
  in `explorer.ts`, not in the data.
- **Nine new marks are needed in `MARKS`:** TensorFlow, Tailwind, Docker,
  Vercel, Angular, Java, C, C#, GitHub Actions. `GitHub` needs none (never
  displayed as a chip; the rail uses a coloured square) and `Vitest` already has
  one. For calibration: `next.js` has no mark today and already renders the
  fallback square on the Spotify card, so fallbacks are a pre-existing condition
  being reduced, not introduced.

This does change section 01, which was already approved — ASL goes from 4 chips
to 6, AutoBoat from 3 to 7, Spotify from 4 to 6 (after the GitHub filter). That
was put to him explicitly and chosen over keeping a separate curated list.

### `src/projects.ts` — `tech` arrays

| Project | Add | Source |
|---|---|---|
| ASL Interpreter + Avatar | TensorFlow, Tailwind, GitHub | *"asl uses tensorflow"*; *"spotify uses both i think as well as the frontend for ASL"* (Tailwind) |
| Buzzer | GitHub Actions, Vitest, GitHub | *"buzzer uses github actions"*; Vitest from the CLAUDE.md content block (*"Vitest+CI"*) |
| FloraSense | GitHub | GitHub-hosted |
| Spotify Visualizer | Vercel, Tailwind, GitHub | CLAUDE.md content block (Vercel); *"spotify uses both"* |
| Cornell AutoBoat | Docker, GitHub Actions, C, C#, GitHub | *"AutoBoat uses Docker and GitHub Actions as well as C and C#"* |
| Maze Engine | GitHub | public repo in CLAUDE.md |

GitHub goes on all seven: *"all of them use GitHub actions or at least GitHub to
host the work."* **GitHub Actions does not** — it stays on Buzzer and AutoBoat,
the two he confirmed CI on. Treating the two as one claim would upgrade hosting
into CI on five projects on his behalf.

**No Vite anywhere** (see Constraints).

### `src/career.ts` — roles

Roles have prose but no `tech` array. **Only `deeptracer` needs one**, because
it is the only role that is a graph node — AutoBoat's node is sourced from its
project entry (see The design). Adding `tech` to `autoboat` as well would create
a second copy of the same facts for nothing to read.

- `deeptracer`: Python, TypeScript, Angular, Java, GitHub — Java from *"UW DAIS
  uses Java as well"*; the rest already in the write-up at `career.ts:45`.

AutoBoat's full list (Python, PyTorch, ROS, Docker, GitHub Actions, C, C#,
GitHub) goes on its `projects.ts` entry, per the table above.

### `src/data.ts` — `SKILLS`

21 items → 27, with every new tool's group pinned here so none is left to
guess:

| Tool | Group |
|---|---|
| SVD | Machine Learning |
| OAuth | Web |
| Recharts | Web |
| IndexedDB | Platform |
| ROS | Platform |
| GitHub | Platform |
| Vitest | Platform |

ROS under Platform is a judgement call and worth stating as one: it is neither a
language nor a library but a robotics runtime and message bus, which is closer to
Docker and Cloudflare than to anything else on the list. A fifth group would need
a fifth colour, and the palette is fixed at the four.
Remove nothing except Vite's graph claim — Vite stays in his skill set, as copy.

**Vitest is in, Transformers and TF-IDF are out.** All three are evidenced in
the CLAUDE.md content block (they also appear in `PROJECTS[].tags`, but that is
dead code and renders nowhere — see the vocabulary section). Only Vitest was
added to the graph, on his call: it says something about how he works rather than what one
model is made of. Transformers and TF-IDF stay hero-side as implementation
detail of the ASL model and FloraSense's retrieval. This is a deliberate
exclusion of evidenced facts, not an oversight — recorded here so nobody
"fixes" it later.

### Node identity

Projects are keyed by `title` today and roles by `id`. The graph needs a stable
join key and a scroll target for the click-through. Add a `slug` to each project
entry rather than matching on display titles.

---

## Copy

Two lines change, both drafted here in his third-person British voice for him to
correct rather than left to the builder:

- **Section 04 lede.** The current one — *"Sorted the way he would reach for
  them, not alphabetically"* — stops being true the moment the section is a
  graph. Replace with: *"Twenty-seven tools, each wired to the work that actually
  used it. Hover one and the crew will show you where it went."*
- **The Vite line**, which is where Vite goes now that it has no wire. Sits
  under the graph beside the readout, set small and faint: *"This page is built
  with Vite and TypeScript, and ships no runtime dependencies at all."*

---

## What's left to the builder

- Exact easing and stagger values beyond the two the prototype pins (90ms
  per-wire dispatch; land-short offset of 58px). Tune by eye.
- How the HTML label layer and the SVG wire layer are kept in register on
  resize — measure-then-draw at mount with a `ResizeObserver` is the obvious
  approach, but the mechanism is the builder's.
- Whether wires are quadratic or cubic Béziers, and their control-point offsets.
- Where the group assertion lives (a `tools.ts` module is the obvious home, and
  would also own `colourOf`, the canonical-name map and the `techMark` key
  normalisation).
- How the readout strip is marked up for screen readers — `aria-live="polite"`
  is the likely answer, but check it against the existing experience-chart
  pattern rather than inventing a second one.
- Test coverage. The branch's lesson, earned the hard way: *presence assertions
  and `hover()` do not test a phone.* Test taps, and test legibility — not just
  existence. At minimum: derived counts match the data, every rendered wire
  corresponds to a real `tech` entry, no tool row renders with zero wires, tap
  opens the right card on a touch viewport, and labels stay readable mid-tour.
