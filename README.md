# Kaustav Mitra — portfolio

A static portfolio site. Vite 6 and TypeScript 5.7, **zero runtime
dependencies** — no framework, no animation library, no WebGL.

```
~62 kB JS (22 kB gzipped) · ~37 kB CSS · 193 Playwright tests
```

## Running it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # tsc --noEmit && vite build
npx playwright test  # desktop (1440×900) and mobile (Pixel 5) projects
```

## How it is put together

Every section is a `xMarkup(): string` paired with a `mountX(root)`, composed
in `src/sections.ts`. Nothing renders from a template engine and nothing
hydrates; the markup is built once as a string and the mount functions attach
behaviour to it.

| | |
|---|---|
| `src/crew.ts` | the motif — labelled cursors that build each section in front of you, moved with `translate3d`. The whole thing costs less per frame than one particle system. |
| `src/motion.ts` | one shared RAF loop, visibility gating, and a `prefers-reduced-motion` switch every section honours. |
| `src/tools.ts` | the single source of truth for what a tool is, and the join between tools and the work that used them. Every count the graph shows is derived here, never typed by hand. |
| `src/axis.ts` | one 2022–2029 scale shared by the experience timeline. No date library. |
| `src/data.ts`, `src/projects.ts`, `src/career.ts` | content. The rule throughout is that the page states no fact that is not in one of these files. |

## Tests

Playwright is the only runner. Data specs import the source modules directly;
DOM specs run against the **built** bundle, so `npm run build` precedes them.
Both projects — desktop and a touch-enabled Pixel 5 — run every DOM spec,
because this codebase has shipped a bug that only touch could find.

## Notes

`progress.md` is the running engineering log: what landed, what each review
caught, and what is still open. `docs/superpowers/` holds the design docs and
implementation plans the sections were built from.
