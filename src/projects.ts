/**
 * The project explorer's single source of truth.
 *
 * Adding a project means adding one object below. Nothing else needs touching:
 * the preview visual is chosen from `category`, the tech marks are looked up by
 * name, and any link you leave out simply does not render.
 */

export type Category = 'ai' | 'vision' | 'robotics' | 'fullstack' | 'data' | 'software'

export interface ProjectLinks {
  demo?: string
  github?: string
  caseStudy?: string
}

export interface ProjectEntry {
  title: string
  category: Category
  categoryLabel: string
  description: string
  tech: string[]
  metric: string
  metricLabel: string
  links: ProjectLinks
  /** Drop a real screenshot in here and it replaces the generated visual. */
  image?: string
}

export const PROJECT_ENTRIES: ProjectEntry[] = [
  {
    title: 'ASL Interpreter + Avatar',
    category: 'vision',
    categoryLabel: 'Computer Vision · Research',
    description:
      'A CLIP-fused transformer reads 100 signs from video, and an avatar signs the reply back. Speech in, signing out, in both directions.',
    tech: ['PyTorch', 'CLIP', 'MediaPipe', 'Python'],
    metric: '0.80',
    metricLabel: 'top-1 · MSASL100',
    links: { github: 'https://github.com/KaustavMitra06' },
  },
  {
    title: 'Buzzer',
    category: 'fullstack',
    categoryLabel: 'Full-Stack · Product',
    description:
      'A study app that grades what you meant rather than what you typed. Offline-first on IndexedDB, tested with Vitest, shipped on Cloudflare Workers.',
    tech: ['React', 'TypeScript', 'IndexedDB', 'Cloudflare'],
    metric: 'Offline',
    metricLabel: 'first, by design',
    links: { demo: 'https://buzzer.dhamakoders.workers.dev/' },
  },
  {
    title: 'FloraSense',
    category: 'data',
    categoryLabel: 'Retrieval · Data',
    description:
      'SVD and TF-IDF over a flower corpus with a language layer on top, and a viewer that assembles the arrangement it found.',
    tech: ['Flask', 'Python', 'SVD', 'RAG'],
    metric: 'CS 4300',
    metricLabel: 'Cornell · showcased',
    links: { demo: 'https://florasense.4300showcase.infosci.cornell.edu/' },
  },
  {
    title: 'Spotify Visualizer',
    category: 'ai',
    categoryLabel: 'Data · Recommendation',
    description:
      'Your own listening charted across time, with a recommendation chat that argues for what you should hear next.',
    tech: ['Next.js', 'TypeScript', 'OAuth', 'Recharts'],
    metric: 'Live',
    metricLabel: 'on Vercel',
    links: { demo: 'https://spotify-data-visualizer-gamma.vercel.app/dashboard' },
  },
  {
    title: 'Cornell AutoBoat',
    category: 'robotics',
    categoryLabel: 'Robotics · Perception',
    description:
      'Perception for an autonomous surface vessel: detection and navigation on a platform where the sensors are wet, the horizon moves, and nothing holds still.',
    tech: ['Python', 'PyTorch', 'ROS'],
    metric: 'Oct 2024',
    metricLabel: 'AI software engineer',
    links: {},
  },
  {
    title: 'Maze Engine',
    category: 'software',
    categoryLabel: 'Systems · Coursework',
    description:
      "Generation and solving in OCaml — Prim's, Wilson's and depth-first — written for CS 3110 and kept because the algorithms are lovely.",
    tech: ['OCaml'],
    metric: 'CS 3110',
    metricLabel: 'Cornell',
    links: { github: 'https://github.com/KaustavMitra06/3110-Group-Project' },
  },
]

/* ── category visuals ─────────────────────────────────────────────────────
 * Abstract representations of what the project does, not fabricated
 * screenshots. Each is a plain SVG; the motion is CSS and is switched off
 * entirely under prefers-reduced-motion.
 * ────────────────────────────────────────────────────────────────────── */

const V = 'stroke-linecap="round" stroke-linejoin="round" fill="none"'

export const CATEGORY_VISUAL: Record<Category, string> = {
  /** A small neural net: three layers, weighted edges firing in sequence. */
  ai: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-ai">
    <g class="vis-edges" stroke-width="1">
      ${[60, 110, 160].map((y1) => [70, 110, 150].map((y2) =>
        `<line x1="78" y1="${y1}" x2="162" y2="${y2}"/>`).join('')).join('')}
      ${[70, 110, 150].map((y1) => [85, 135].map((y2) =>
        `<line x1="162" y1="${y1}" x2="246" y2="${y2}"/>`).join('')).join('')}
    </g>
    <g class="vis-nodes" stroke-width="1.4">
      ${[60, 110, 160].map((y, i) => `<circle cx="78" cy="${y}" r="7" style="--n:${i}"/>`).join('')}
      ${[70, 110, 150].map((y, i) => `<circle cx="162" cy="${y}" r="7" style="--n:${i + 3}"/>`).join('')}
      ${[85, 135].map((y, i) => `<circle cx="246" cy="${y}" r="7" style="--n:${i + 6}"/>`).join('')}
    </g>
  </svg>`,

  /** Hand landmarks inside a tracking box — what the ASL model actually sees. */
  vision: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-vision">
    <rect class="vis-box" x="88" y="40" width="144" height="140" stroke-width="1.2" stroke-dasharray="7 6"/>
    <g stroke-width="1.1" class="vis-bones">
      <path d="M160 168V116M160 116l-26-22M160 116l-9-30M160 116l9-32M160 116l26-24M160 116l34-6"/>
    </g>
    <g class="vis-marks" stroke-width="1.4">
      ${[[160, 168], [160, 116], [134, 94], [151, 86], [169, 84], [186, 92], [194, 110]]
        .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.5" style="--n:${i}"/>`).join('')}
    </g>
    <text class="vis-tag" x="92" y="33" font-size="11">hand · 0.94</text>
  </svg>`,

  /** A radar sweep over a planned path, which is the AutoBoat problem in one picture. */
  robotics: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-robotics">
    <g stroke-width="1" class="vis-rings">
      ${[34, 56, 78].map((r) => `<circle cx="160" cy="112" r="${r}"/>`).join('')}
    </g>
    <line class="vis-sweep" x1="160" y1="112" x2="160" y2="34" stroke-width="1.4"/>
    <path class="vis-path" d="M72 176c40 0 44-46 88-46s48-44 88-44" stroke-width="1.4" stroke-dasharray="5 7"/>
    <g class="vis-pings" stroke-width="1.4">
      <circle cx="206" cy="78" r="3.5" style="--n:0"/>
      <circle cx="118" cy="142" r="3.5" style="--n:1"/>
      <circle cx="214" cy="146" r="3.5" style="--n:2"/>
    </g>
  </svg>`,

  /** Client, edge and store — a system diagram, not decoration. */
  fullstack: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-stack">
    <g stroke-width="1.2">
      <rect x="40" y="44" width="80" height="44"/>
      <rect x="120" y="132" width="80" height="44"/>
      <rect x="200" y="44" width="80" height="44"/>
    </g>
    <g class="vis-flow" stroke-width="1" stroke-dasharray="4 6">
      <path d="M80 88v22h80v22"/>
      <path d="M240 88v22h-80v22"/>
    </g>
    <text class="vis-tag" x="52" y="70" font-size="10">client</text>
    <text class="vis-tag" x="137" y="158" font-size="10">worker</text>
    <text class="vis-tag" x="216" y="70" font-size="10">store</text>
  </svg>`,

  /** A pipeline: source, two transforms, sink, with packets moving along it. */
  data: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-data">
    <g stroke-width="1.2">
      <rect x="34" y="92" width="52" height="38"/>
      <rect x="118" y="92" width="52" height="38"/>
      <rect x="202" y="92" width="52" height="38"/>
      <path d="M270 92v38"/>
    </g>
    <g stroke-width="1" class="vis-rails"><path d="M86 111h32M170 111h32M254 111h16"/></g>
    <g class="vis-packets" stroke-width="0" fill="currentColor">
      <rect x="86" y="108" width="7" height="6" style="--n:0"/>
      <rect x="170" y="108" width="7" height="6" style="--n:1"/>
    </g>
    <text class="vis-tag" x="40" y="150" font-size="10">corpus</text>
    <text class="vis-tag" x="124" y="150" font-size="10">tf-idf</text>
    <text class="vis-tag" x="208" y="150" font-size="10">svd</text>
  </svg>`,

  /** A terminal, typing. */
  software: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-software">
    <rect x="56" y="48" width="208" height="124" stroke-width="1.2"/>
    <path d="M56 76h208" stroke-width="1"/>
    <g stroke-width="1.3"><circle cx="72" cy="62" r="3"/><circle cx="86" cy="62" r="3"/><circle cx="100" cy="62" r="3"/></g>
    <path d="M78 102l12 11-12 11" stroke-width="1.4"/>
    <g class="vis-lines" stroke-width="1.2">
      <path d="M102 113h54" style="--n:0"/>
      <path d="M78 140h92" style="--n:1"/>
      <path d="M78 156h58" style="--n:2"/>
    </g>
  </svg>`,
}

/* ── tech marks ───────────────────────────────────────────────────────────
 * Simplified marks for the stack, drawn in one stroke weight so the row reads
 * as one family rather than a scrapbook of pasted brand assets. Anything not
 * listed falls back to a neutral module glyph, so a new tech never breaks the
 * layout.
 * ────────────────────────────────────────────────────────────────────── */

const MARKS: Record<string, string> = {
  react: `<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>`,
  'next.js': `<circle cx="12" cy="12" r="9.2"/><path d="M8.6 16V8.4l7.2 8.4M15.4 8.4V14"/>`,
  typescript: `<rect x="3" y="3" width="18" height="18"/><path d="M7 11h5M9.5 11v6M14 16.4c.8.6 1.7.9 2.6.6.9-.3 1-1.4.2-1.9-.7-.4-2.4-.5-2.6-1.7-.1-.9.8-1.6 1.8-1.5.6 0 1.2.2 1.6.6"/>`,
  python: `<path d="M12 3c-3 0-4.6.9-4.6 2.8V9h5v1H5.6C3.7 10 3 11.6 3 14s.7 4 2.6 4H7v-2.6c0-1.6 1.2-2.8 2.8-2.8h4.4c1.5 0 2.8-1.1 2.8-2.6V5.8C17 3.9 15 3 12 3z"/><circle cx="9.6" cy="6.2" r=".9"/>`,
  pytorch: `<path d="M12 3.2 6.6 8.6a7.6 7.6 0 1 0 10.8 0z"/><circle cx="14.6" cy="7.1" r="1.1"/>`,
  flask: `<path d="M10 3v6.2L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.2V3"/><path d="M8.6 3h6.8M7.6 14.4h8.8"/>`,
  cloudflare: `<path d="M17.4 17.5H6.2A3.2 3.2 0 1 1 7 11.2a5 5 0 0 1 9.4 1.4 2.8 2.8 0 0 1 1 4.9z"/>`,
  indexeddb: `<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6"/><path d="M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>`,
  mediapipe: `<circle cx="5.5" cy="18" r="2.2"/><circle cx="12" cy="6" r="2.2"/><circle cx="18.5" cy="18" r="2.2"/><path d="M7 16.2 10.8 8M13.2 8 17 16.2M7.7 18h8.6"/>`,
  clip: `<path d="M8.5 4.5H5.5v15h3M15.5 4.5h3v15h-3"/><circle cx="12" cy="12" r="2.2"/>`,
  ocaml: `<path d="M3.5 7.5c2.6 0 2.6 9 5.2 9s2.6-9 5.2-9 2.6 9 5.2 9"/><path d="M3.5 19.5h17"/>`,
  oauth: `<circle cx="9" cy="12" r="4"/><path d="M13 12h8M18 12v3M20.6 12v2"/>`,
  recharts: `<path d="M3.5 20h17"/><path d="M7 20v-6M12 20V5M17 20v-9"/>`,
  svd: `<rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 9.5h17M3.5 15.5h17M9.5 3.5v17M15.5 3.5v17"/>`,
  rag: `<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19v16H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M8 9h7M8 13h5"/>`,
  ros: `<circle cx="6" cy="6" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="12" cy="17" r="2.4"/><path d="M7.8 7.6 10.6 15M13.4 15l2.8-7.4M8.4 6h7.2"/>`,
  vitest: `<path d="M4 5.5 12 19l8-13.5"/><path d="M9.5 5.5h5"/>`,
}

const FALLBACK = `<rect x="4" y="4" width="16" height="16"/><path d="M9 9h6v6H9z"/>`

export function techMark(name: string): string {
  const key = name.toLowerCase()
  return `<svg viewBox="0 0 24 24" ${V} stroke-width="1.3" aria-hidden="true">${MARKS[key] ?? FALLBACK}</svg>`
}
