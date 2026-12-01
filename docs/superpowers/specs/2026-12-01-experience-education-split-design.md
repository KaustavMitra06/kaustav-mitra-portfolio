# Experience / Education split — design

**Date:** 2026-12-01
**Status:** awaiting approval
**Supersedes:** the uncommitted timeline work in `src/experience.ts` (2026-11-30)

---

## Intent, and why

Section 02 is currently a single "Experience" timeline holding two jobs and the
Cornell degree. Two things are wrong with it, both raised by Kaustav:

1. **The dates read as arbitrary.** The year axis is a strip at the top of the
   chart only (`styles.css:530`), and its gridlines stop where the rows begin. Each
   bar then floats in a 109 px empty track with nothing behind it to measure
   against, no label at either end, and no marker for today. A bar ending in
   mid-2026 genuinely does end nowhere in particular.
2. **Everything is always on screen.** He wants to hover a role and have it open,
   the way the hero collage already behaves, instead of reading every detail at once.

Underneath both: there is now far more content than the section was built for —
full write-ups for each role, and 28 courses across five semesters.

## Goals

- A viewer can tell **when** each thing happened, and **how long** it ran, without
  tracing anything back to a header.
- "Present" means a specific, visible point in time.
- The two engineering roles are visibly **concurrent** — that is the one genuinely
  interesting fact in his record and the reason this is a chart at all.
- Coursework is complete and browsable without burying the roles.
- Detail is available on demand, not dumped.

## Non-goals

- Reworking Work, Skills, Contact or the hero.
- Deploying. The site still has no remote and is not live.
- A general-purpose charting abstraction. Two bars and one scale.

## Anti-goals — this fails even if it ships

- The chart becomes taller than the content justifies. The committed version is
  734 px for three rows, mostly air; that is the thing being fixed, not kept.
- A phone visitor never sees the overlap. If the chart degrades to a plain list on
  mobile, the section has lost its argument for the majority of traffic.
- Any invented credential. Every claim traces to text Kaustav wrote.

## Constraints

- **Zero runtime dependencies.** No chart library, no date library. This is the
  defining property of the v3 rebuild (20.9 KB JS, down from 1.74 MB).
- Design system is fixed: `#0A0A0A` / `#FAFAFA`, one vermillion `#FF3D00` used
  only for interaction, zero border-radius, no shadows, Spectral italic display.
- `prefers-reduced-motion` must land on a calm, complete page.
- Touch targets stay ≥ 44 px.
- Third person, British spelling — matches the live copy ("last line of defence").
- No sideways scroll anywhere on the page; an existing spec asserts this.

## Approaches considered

All three were built as throwaway prototypes in `site/proto/` and clicked through.

**A — In-row expansion.** Hover opens the row where it sits; Cornell's expansion
carries all 28 courses. One interaction, nothing new to learn. Rejected: Cornell's
open state is enormous, row heights go wildly uneven, and a tall hover-expand is
fragile — drift off it and it collapses mid-read.

**B — Tight chart, side panel.** Rows stay short; a panel beside the chart swaps
content, reusing the hero's note-block pattern. Coursework below on a ruler sharing
the year scale. Rejected despite being the recommendation: it keeps Cornell on the
chart, which means the coursework and the degree stay split across two places.

**C — Split out. ← chosen.** The chart carries the two engineering roles and
nothing else. Education becomes its own section with the degree, the minors and the
full course grid.

**Why C wins:** the chart gets simple enough that the overlap is the only thing it
says, and Education gets enough room that 28 courses stop being a problem to solve.
The cost — Cornell leaves the chart, so the degree-runs-concurrent-with-both-jobs
reading is weakened — is paid back by the chart foot note, which states it in words.

## The design

### Structure

Section 02 **Experience** → the chart, two rows, hover-to-expand.
Section 03 **Education** → degree card, minors, three paragraphs, course grid.
Skills renumbers to 04, Contact to 05. Nav gains **Education** between Experience
and Skills (his call).

### Making the dates legible — applies to the chart in both orientations

- Year gridlines run the **full height of the plot**, not just the header strip.
- Every bar carries its **own start and end date, inside the bar** — so the bar is
  self-describing and the header is a convenience, not a dependency.
- A **TODAY line** crosses the chart at the current month. Open-ended bars fade out
  under a mask rather than stopping, so they do not read as having an end date.
- Row hover uses a **translucent** background so gridlines stay visible through it.
  (Found in the spike: an opaque hover painted over them.)
- Study spans are dashed and grey; work spans are solid vermillion. Different kinds
  of claim should not look identical.

### Interaction

Lifted from the hero (`hero.ts:74–123`), because the page already teaches it:

- `pointerenter` and `focus` both select.
- Selection is **sticky** — it stays until another row is touched. This is what
  stops a row flickering as the pointer crosses it.
- Click and Enter/Space toggle, so the keyboard and touch both work.
- Expansion animates `grid-template-rows: 0fr → 1fr`; the inner wrapper has
  `overflow: hidden`. No measured heights, no JS layout.
- Under `prefers-reduced-motion`, rows open instantly and nothing is hidden.

### Mobile — the chart rotates, it does not degrade

Below 820 px the chart turns **vertical**: years run down the left edge, each role
is a vertical bar in its own column, the TODAY line is horizontal. Two roles means
two narrow columns, which fits a 393 px screen.

This is the decision that resolves the currently-failing spec. The committed CSS
forces every bar to `left: 20px; width: auto` on mobile, so all three report an
identical left edge and the bars encode nothing. Rotating keeps them proportional.

### Content

Third person throughout. Three corrections to what is on the page today:

| Was | Is |
|---|---|
| `B.S. Computer Science` | **B.A.** Computer Science |
| no minors | minors in **Artificial Intelligence** and **Applied Economics & Management** |
| no result | **5th globally · 1st among U.S. teams — RoboBoat 2026** |

The RoboBoat result renders as a marked result on the AutoBoat row, not in the
generic awards strip — it is a team placement, not a personal award.

Coursework: five terms, Fall 2024 → Fall 2026, 28 courses, verbatim from what he
supplied. Courses he gave without a title (ASIAN 2211, INFO 1260, PE 1300, MUSIC
1101, NS 2470, ASIAN 4377, ASTRO 2201, INFO 4505) render as code only — **no
titles are to be invented for them.**

Leadership and Awards keep their two panels, below Education. Leadership carries
three entries:

| Org | Role |
|---|---|
| American Red Cross | NW Youth Council Vice Chair |
| American Red Cross Club | President |
| Club Soccer | Goalkeeper · Captain, nine seasons |

"Nine seasons" is not new — it is what the hero already says ("Nine years in goal
taught me to read a shot before it is taken") and what the deleted `ROSTER` said.
**No club or school team name is invented**; if Kaustav supplies one it replaces
"Club Soccer".

### Testing

Existing specs that must be updated, not deleted:
- the `.role` → `.tl-row` reveal count (rows drop from 3 to 2 in the chart)
- the no-sideways-scroll assertion still has to hold with the vertical mobile chart

New specs:
- both bars are open-ended and overlap on the axis — **scoped to desktop**, with a
  separate mobile spec asserting the vertical layout keeps them proportional
- durations are computed, not written down
- every course Kaustav supplied appears exactly once
- an expanded row's touch targets stay ≥ 44 px
- reduced-motion visitors get a complete, readable section

## Left to the builder

- Exact breakpoint behaviour between 820 px and 1040 px.
- Whether the vertical mobile chart keeps the per-bar date labels inside the bar or
  moves them to the column head — decide from how it actually reads at 393 px.
- Course-grid column count at intermediate widths.
- Whether `experience.ts` and a new `education.ts` are separate modules (likely) or
  one — decide on file size once written.

## Known open item, not in scope

`src/data.ts` still exports `ROSTER` in the committed tree; the uncommitted work
already deletes it. That deletion rides along with this change.
