# Section 05 — "Let's Talk" as a card the crew builds

**Status:** short design, awaiting approval
**Date:** 2026-12-01
**Supersedes:** the three `.contact-card` links and footer in `src/sections.ts`

---

## Intent

Section 05 is three `<a>` cards whose only interaction is a background change, plus a
footer. It is the one band the crew never touches, which is conspicuous on a page whose
whole motif is agents building things in front of you — and it is the band that decides
whether anyone actually contacts him.

His brief: *"the 'Let's talk' looks really basic and this should be professional but also
showcase skills in frontend."* Chosen shape: **A + D, built by the agents.**

## Goals

1. **One obvious action.** Email, large, with copy-to-clipboard. Everything else secondary.
2. **The availability claim becomes data.** The lede already says he is open to 2027
   internships; today that is grey body text. It becomes a live status.
3. **A face.** The page currently never shows him.
4. **The crew's last job.** They assemble the card on reveal — the payoff for the footer's
   "built from black by seven agents", which is presently an unearned claim.

## Non-goals

- A contact form. No backend, and a form is a worse `mailto:` for a recruiter.
- The terminal (option C). Real and impressive, but it asks a hiring manager to play a
  game to find an email address. Section 04 is already the showing-off.
- Social embeds, visitor counters, analytics. The footer promises none and means it.

## Anti-goals

- **Anything that delays the email.** If the crew's animation stands between a visitor and
  the address, the section has failed at the only job it has.
- **A claim he did not make.** See Content integrity.
- **A dead "Résumé" button.** Better absent than present and broken. *(2026-12-02: he
  supplied a PDF, so the button is live. The rule stands — it renders off `ME.resume`.)*

## Constraints

- Vite 6 + TS 5.7, **zero runtime dependencies**. Existing tokens; vermillion for
  interaction only. British spelling, third person.
- `prefers-reduced-motion`: the card renders assembled, no agents. `assemble()` in
  `crew.ts` already does this when `isStill()`.
- Keyboard: every control reachable and visibly focused; the copy button is a real
  `<button>`, the email a real `mailto:` link.
- The crew is the existing `createAgents` / `assemble` vocabulary from `src/crew.ts` —
  no new motion engine.

### Content integrity

Same rule as section 04: nothing on the card may be invented.

| Shown | Source |
|---|---|
| Open · Summer 2027 | existing section 05 lede |
| Machine learning · perception · applied research | same lede |
| Software engineering | he asked for it by name; also his résumé's own headline |
| Full-stack | `career.ts:62` |
| Ithaca, New York | `ME.location` |
| May 2028 · Cornell | `EDUCATION` in `career.ts` |
| Local time | derived from `America/New_York` at runtime |
| Email, GitHub, LinkedIn | `ME` |
| Résumé | the PDF he supplied, shipped in `public/` |

**One thing is NOT sourced and is cut:**

- **"Replies within — a day, usually."** I wrote that for the prototype and he never said
  it. It is a promise to a stranger. **Cut.** Keep only if he confirms.

**The résumé — settled 2026-12-02.** He attached two: a one-page
`Kaustav_Mitra_AI_ML_Portfolio_Resume.pdf` (81 KB) and a two-page
`Kaustav_Mitra_Comprehensive_Portfolio_Resume.pdf` (87 KB). **The one-pager ships**, as
`public/kaustav-mitra-resume.pdf`. My call, for the reason the whole section exists: a
recruiter who clicks this is scanning, and the site already *is* the comprehensive
version — the two-pager would be the same content twice, once worse. Easy to swap: it is
one string in `ME`.

Nothing on the card is read off the PDF; it is a download, not a source. The one fact
worth noting is that its contents and the card's agree — Cornell, May 2028,
`km992@cornell.edu` — and that it also carries his home address (Woodinville, WA) and
phone number, which the card does not and will not. That is his to decide, and it is in
the hand-over notes.

## Approaches

Four were prototyped and shown in the browser
(`.superpowers/brainstorm/2911-1796155975/content/contact-options.html`).

| | Approach | Outcome |
|---|---|---|
| A | **The Card** — portrait, one big email, facts, CTAs | **Chosen (base)** |
| B | **The Handoff** — crew carry each contact method into place | **Chosen (the reveal)** |
| C | **The Terminal** — a working prompt, `whoami` / `resume` | Not chosen: hides the email behind a game |
| D | **The Status Board** — availability as a grid of data | **Chosen (the body)** |

His words: *"I like the card… A + D works as long as it's built with the agents."*
So: A's shape, D's cells as the card's body, B's assembly as the reveal. Folding D in also
fixes a real defect visible in the prototype — A's body is shorter than its portrait, which
left a dead gap above the buttons.

## The design

```
 05 ─────────
 Let's Talk
 Open to 2027 internships and new-grad roles in machine learning,
 perception and applied research.

 ┌───────────────┬──────────────────────────────────────────────┐
 │               │ ● AVAILABLE · SUMMER 2027                    │
 │               │                                              │
 │   portrait    │ km992@cornell.edu            [copy]          │
 │   (2:3)       │ ──────────────────────────────────────────── │
 │               │ BASED IN        LOCAL TIME      GRADUATING   │
 │               │ Ithaca, NY      23:02 ET        May 2028     │
 │               │ ──────────────────────────────────────────── │
 │               │ LOOKING FOR                                  │
 │  Ithaca, NY   │ [machine learning][perception][applied…]     │
 │               │ ──────────────────────────────────────────── │
 │               │ [Email him] [Résumé] [GitHub] [LinkedIn]     │
 └───────────────┴──────────────────────────────────────────────┘
 Kaustav Mitra · Ithaca, New York
 Built from black by seven agents. No tracking, no cookies…
```

**The reveal.** On first visibility the crew flies in and assembles the card in six
targets — portrait, status row, email, facts, looking-for, CTAs — then two agents sign the
footer. This is `assemble()` pointed at a new set of targets, with its existing marquee and
stagger. Six targets, seven agents, so none is reused: the same rule section 04 learned the
hard way.

**The email is never gated.** It is in the DOM, selectable and clickable from the first
frame; the assembly only animates the reveal of already-present content. Under reduced
motion the whole card is simply there.

**Copy button.** `navigator.clipboard.writeText`, with a 1.4s "Copied" state and a
fallback to selecting the text if the API is unavailable (it needs a secure context).

**Below 760px** the grid becomes one column: portrait first at a wider crop ratio, then the
body. The CTA row wraps; touch targets stay ≥44px, which the branch already tests for.

## The photograph

Source: `Face Images/USE THIS ONE.jpg`, 4896×3672 — he is the middle of three.

Crop `(1895, 165) → (3533, 2622)`, 2:3, **with his nose on the frame's centre line** — his
own reference point, and the right one: his head is turned, so centring the hair mass or
the glasses still read as off-centre. Measured, not estimated: the nose sat at 45% of the
width and the crop moved 82px left to bring it to 50%.

Revised twice. The first crop `(1951, 288) → (3384, 2438)` clipped the top of his hair and
left him reading left-of-centre. The claim in the first draft that the framing "excludes
both neighbours" was **wrong** — the person on his left is in every crop wide enough to
hold his head. She appears only as unlit hair at the right edge, with no face, which the
vignette carries.

**In colour, at his request** — saturation 0.90, +12% contrast, −2% brightness, a slight
green pull-back and blue lift to neutralise the yellow room light, a strong elliptical
vignette, and blacks lifted to `#090909` so the frame sits on the page rather than punching
a hole in it.

The vignette is doing real work here and is not decoration: it is what keeps the colour on
his face rather than on a lit wall and a vase of roses behind him. Full colour with a flat
background would be the one element on the page fighting the palette.

- Ships as `site/public/kaustav.jpg`, 720×1080, quality 90 (~120 KB).
- A 1200×1800 master is kept out of the repo; the graded file is the artefact.
- **Settled: colour, not monochrome.** The page's one-colour rule bends for a photograph;
  vermillion stays reserved for interaction, and the portrait carries no vermillion.

He was asked about AI-removing a neighbour. Not needed, and not available here — this
session has no inpainting tool, and cloning over curly hair against a patterned wall looks
faked. Recentring solved it.

## Data changes

`ME` in `src/data.ts` gains the facts the card states, so nothing is hard-coded in markup:

```ts
status: { open: true, from: 'Summer 2027' }
seeking: ['Machine learning', 'Software engineering', 'Perception', 'Applied research', 'Full-stack']
timezone: 'America/New_York'
graduating: 'May 2028'
portrait: '/kaustav.jpg'
resume: '/kaustav-mitra-resume.pdf'
```

`resume` is a `string | undefined`, and the button renders only when it is set — the same
"render only what exists" rule `explorer.ts` already uses for project links. It is set
now; clearing it removes the button and nothing else.

## What's left to the builder

- Which six elements the crew marquees, and the stagger. `assemble()`'s defaults are a
  reasonable start.
- Whether the portrait ships a WebP alongside the JPEG. Worth it, not required.
- Exact focus-visible treatment on the copy button, matching the existing `.btn` pattern.
- Tests, in the style the branch now uses: the email is present and correct before any
  animation runs; the copy button writes the address; reduced motion yields a complete card
  and zero live agents; the résumé button points at a file that is actually on disk; and
  the card states no fact that is not in `ME` or `career.ts`.
