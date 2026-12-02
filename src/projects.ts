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
  /** A walkthrough or recording. Labelled as a video, never as a live demo. */
  video?: string
  github?: string
  caseStudy?: string
}

export interface ProjectEntry {
  /** Stable join key: the URL hash, and how the skill graph addresses this entry. */
  slug: string
  title: string
  category: Category
  categoryLabel: string
  description: string
  tech: string[]
  metric: string
  metricLabel: string
  links: ProjectLinks
  /** Key into PROJECT_VISUAL. Falls back to the category drawing if omitted. */
  visual?: string
  /** Drop a real screenshot in here and it replaces any drawing. */
  image?: string
}

export const PROJECT_ENTRIES: ProjectEntry[] = [
  {
    slug: 'asl',
    title: 'ASL Interpreter + Avatar',
    visual: 'asl',
    category: 'vision',
    categoryLabel: 'Computer Vision · Research',
    description:
      'A CLIP-fused transformer reads 100 signs from video, and an avatar signs the reply back. Speech in, signing out, in both directions.',
    tech: ['PyTorch', 'CLIP', 'MediaPipe', 'Python', 'TensorFlow', 'Tailwind', 'GitHub'],
    metric: '0.80',
    metricLabel: 'top-1 · MSASL100',
    links: {
      demo: 'https://signal-cb7.pages.dev/',
      github: 'https://github.com/KaustavMitra06',
    },
  },
  {
    slug: 'buzzer',
    title: 'Buzzer',
    visual: 'buzzer',
    category: 'fullstack',
    categoryLabel: 'Full-Stack · Product',
    description:
      'A study app that grades what you meant rather than what you typed. Offline-first on IndexedDB, tested with Vitest, shipped on Cloudflare Workers.',
    tech: ['React', 'TypeScript', 'IndexedDB', 'Cloudflare', 'GitHub Actions', 'Vitest', 'GitHub'],
    metric: 'Offline',
    metricLabel: 'first, by design',
    links: { demo: 'https://buzzer.dhamakoders.workers.dev/' },
  },
  {
    slug: 'florasense',
    title: 'FloraSense',
    visual: 'florasense',
    category: 'data',
    categoryLabel: 'Retrieval · Data',
    description:
      'SVD and TF-IDF over a flower corpus with a language layer on top, and a viewer that assembles the arrangement it found.',
    tech: ['Flask', 'Python', 'SVD', 'RAG / LLMs', 'GitHub'],
    metric: 'CS 4300',
    metricLabel: 'Cornell · showcased',
    links: { demo: 'https://florasense.4300showcase.infosci.cornell.edu/' },
  },
  {
    slug: 'spotify',
    title: 'Spotify Visualizer',
    visual: 'spotify',
    category: 'ai',
    categoryLabel: 'Data · Recommendation',
    description:
      'Your own listening charted across time, with a recommendation chat that argues for what you should hear next.',
    tech: ['Next.js', 'TypeScript', 'OAuth', 'Recharts', 'Vercel', 'Tailwind', 'GitHub'],
    metric: 'Live',
    metricLabel: 'on Vercel',
    links: { demo: 'https://spotify-data-visualizer-gamma.vercel.app/dashboard' },
  },
  {
    slug: 'autoboat',
    title: 'Cornell AutoBoat',
    visual: 'autoboat',
    category: 'robotics',
    categoryLabel: 'Robotics · Perception',
    description:
      'Perception for an autonomous surface vessel: detection and navigation on a platform where the sensors are wet, the horizon moves, and nothing holds still.',
    tech: ['Python', 'PyTorch', 'ROS', 'Docker', 'GitHub Actions', 'C', 'C#', 'GitHub'],
    metric: 'Oct 2024',
    metricLabel: 'AI software engineer',
    links: {},
  },
  {
    slug: 'maze',
    title: 'Maze Engine',
    visual: 'maze',
    category: 'software',
    categoryLabel: 'Systems · Coursework',
    description:
      "Generation and solving in OCaml — Prim's, Wilson's and depth-first — written for CS 3110 and kept because the algorithms are lovely.",
    tech: ['OCaml', 'GitHub'],
    metric: 'CS 3110',
    metricLabel: 'Cornell',
    links: {
      video: 'https://www.youtube.com/watch?v=m3mfLfB8kA8',
      github: 'https://github.com/KaustavMitra06/3110-Group-Project',
    },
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

/* ── project visuals ──────────────────────────────────────
 * One drawing per project, describing what it actually does. These are
 * abstractions of the mechanism — never fabricated screenshots or invented
 * results. A project with no entry here falls back to its category drawing, so
 * adding one is still a single object in PROJECT_ENTRIES.
 * ──────────────────────────────────────────────────────────── */

export const PROJECT_VISUAL: Record<string, string> = {
  /** video in → landmarks → gloss token → the avatar signs it back */
  asl: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-vision">
    <rect x="16" y="54" width="94" height="94" stroke-width="1.2"/>
    <text class="vis-tag" x="16" y="46" font-size="9">VIDEO IN</text>
    <g stroke-width="1"><path d="M63 132V104M63 104l-16-13M63 104l-6-19M63 104l7-20M63 104l16-13"/></g>
    <g class="vis-marks" stroke-width="1.3"><circle cx="63" cy="132" r="3.4" style="--n:0"/><circle cx="63" cy="104" r="3.4" style="--n:1"/><circle cx="47" cy="91" r="3.4" style="--n:2"/><circle cx="57" cy="85" r="3.4" style="--n:3"/><circle cx="70" cy="84" r="3.4" style="--n:4"/><circle cx="79" cy="91" r="3.4" style="--n:5"/></g>
    <path class="vis-flow" d="M118 101h26" stroke-width="1.1" stroke-dasharray="4 5"/>
    <rect x="148" y="88" width="62" height="26" stroke-width="1.2"/>
    <text class="vis-tag vis-gloss" x="159" y="105" font-size="11">HELLO</text>
    <text class="vis-tag" x="148" y="80" font-size="9">GLOSS</text>
    <path class="vis-flow" d="M216 101h18" stroke-width="1.1" stroke-dasharray="4 5"/>
    <g stroke-width="1.4" class="vis-avatar">
      <circle cx="272" cy="70" r="11"/>
      <path d="M272 81v36M272 94l-18 13M272 94l17-19M272 117l-12 26M272 117l12 26"/>
    </g>
    <text class="vis-tag" x="224" y="48" font-size="9">AVATAR REPLIES</text>
  </svg>`,

  /** a typed answer scored against what was meant, with the network switched off */
  buzzer: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-stack">
    <rect x="26" y="40" width="168" height="52" stroke-width="1.2"/>
    <text class="vis-tag" x="26" y="32" font-size="9">WHAT YOU TYPED</text>
    <g class="vis-lines" stroke-width="1.2">
      <path d="M40 60h116" style="--n:0"/><path d="M40 76h72" style="--n:1"/>
    </g>
    <path class="vis-flow" d="M110 92v22" stroke-width="1.1" stroke-dasharray="4 5"/>
    <text class="vis-tag" x="26" y="112" font-size="9">SEMANTIC MATCH</text>
    <rect x="26" y="120" width="168" height="14" stroke-width="1.2"/>
    <rect class="vis-fill" x="27" y="121" width="166" height="12" stroke="none" fill="currentColor" opacity=".85"/>
    <text class="vis-tag vis-gloss" x="26" y="154" font-size="11">0.86 · CORRECT</text>
    <g stroke-width="1.2" class="vis-offline">
      <path d="M258 96h-14a13 13 0 0 1-1.6-25.9A21 21 0 0 1 282 76a11 11 0 0 1 2 19.6"/>
      <path d="M234 58l54 50"/>
    </g>
    <text class="vis-tag" x="232" y="126" font-size="9">NO NETWORK</text>
  </svg>`,

  /** a term–document matrix factorised, and the arrangement that comes back */
  florasense: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-data">
    <text class="vis-tag" x="20" y="46" font-size="9">TERM × DOC</text>
    <g stroke-width="1" class="vis-matrix">
      <rect x="20" y="54" width="78" height="78"/>
      <path d="M20 80h78M20 106h78M46 54v78M72 54v78"/>
      <rect x="21" y="55" width="24" height="24" stroke="none" fill="currentColor" style="--n:0"/><rect x="73" y="81" width="24" height="24" stroke="none" fill="currentColor" style="--n:1"/><rect x="47" y="107" width="24" height="24" stroke="none" fill="currentColor" style="--n:2"/>
    </g>
    <text class="vis-tag" x="110" y="98" font-size="13">=</text>
    <g stroke-width="1">
      <rect x="130" y="54" width="24" height="78"/>
      <rect x="162" y="54" width="24" height="24"/>
      <rect x="194" y="54" width="78" height="24"/>
    </g>
    <text class="vis-tag" x="137" y="146" font-size="10">U</text>
    <text class="vis-tag" x="169" y="146" font-size="10">Σ</text>
    <text class="vis-tag" x="228" y="146" font-size="10">Vᵀ</text>
    <g class="vis-marks" stroke-width="1.3">
      <path d="M176 198v-26M158 198v-18M194 198v-20M146 198h60"/>
      <circle cx="176" cy="168" r="7.5" style="--n:0"/>
      <circle cx="158" cy="176" r="5.5" style="--n:1"/>
      <circle cx="194" cy="174" r="5.5" style="--n:2"/>
    </g>
    <text class="vis-tag" x="214" y="194" font-size="9">BOUQUET</text>
  </svg>`,

  /** months of listening, and the argument for what comes next */
  spotify: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-data">
    <text class="vis-tag" x="24" y="44" font-size="9">MINUTES LISTENED</text>
    <path d="M24 148h152" stroke-width="1.1"/>
    <g class="vis-bars" stroke="none" fill="currentColor"><rect x="30" y="122" width="13" height="26" opacity=".75" style="--n:0"/><rect x="52" y="104" width="13" height="44" opacity=".75" style="--n:1"/><rect x="74" y="114" width="13" height="34" opacity=".75" style="--n:2"/><rect x="96" y="90" width="13" height="58" opacity=".75" style="--n:3"/><rect x="118" y="76" width="13" height="72" opacity=".75" style="--n:4"/><rect x="140" y="98" width="13" height="50" opacity=".75" style="--n:5"/></g>
    <text class="vis-tag" x="24" y="166" font-size="9">JAN</text>
    <text class="vis-tag" x="150" y="166" font-size="9">JUN</text>
    <path d="M198 54h98v54h-60l-15 16v-16h-23z" stroke-width="1.2"/>
    <text class="vis-tag" x="210" y="76" font-size="9">TOP GENRE</text>
    <text class="vis-tag vis-gloss" x="210" y="96" font-size="12">HARD BOP</text>
    <text class="vis-tag" x="198" y="144" font-size="9">PLAY THIS NEXT</text>
    <g class="vis-lines" stroke-width="1.2">
      <path d="M198 158h92" style="--n:0"/><path d="M198 174h58" style="--n:1"/>
    </g>
  </svg>`,

  /** buoys on open water, one detected, and a route threaded between them */
  autoboat: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-robotics">
    <g stroke-width=".9" class="vis-rails" opacity=".45"><path d="M18 56 h284"/><path d="M18 88 h284"/><path d="M18 120 h284"/><path d="M18 152 h284"/><path d="M18 184 h284"/></g>
    <path class="vis-path" d="M38 182c46 0 38-44 82-44s42-46 92-46 42 22 72 22" stroke-width="1.4" stroke-dasharray="6 7"/>
    <g class="vis-pings" stroke-width="1.3">
      <circle cx="120" cy="106" r="6" style="--n:0"/>
      <circle cx="212" cy="154" r="6" style="--n:1"/>
      <circle cx="254" cy="76" r="6" style="--n:2"/>
    </g>
    <rect class="vis-box" x="100" y="86" width="40" height="40" stroke-width="1.2" stroke-dasharray="5 5"/>
    <text class="vis-tag vis-gloss" x="100" y="80" font-size="9">BUOY 0.91</text>
    <g stroke-width="1.5" class="vis-boat">
      <path d="M24 188l12-10 12 10-6 9H30z"/><path d="M36 178v-18"/>
    </g>
    <text class="vis-tag" x="248" y="112" font-size="9">HEADING</text>
  </svg>`,

  /** a maze, and the route the solver took through it */
  maze: `<svg viewBox="0 0 320 220" ${V} aria-hidden="true" class="vis vis-software">
    <rect x="60" y="30" width="200" height="160" stroke-width="1.3"/>
    <g stroke-width="1" opacity=".8">
      <path d="M100 30v40M140 70v40M180 30v40M220 70v80M100 110v40M140 150v40"/>
      <path d="M60 70h40M140 70h40M100 110h40M180 110h40M60 150h40M140 150h40M180 150h40"/>
    </g>
    <path class="vis-solve" d="M80 30v60h40v40h40V70h40v80h40v40" stroke-width="2.4" stroke-dasharray="420" stroke-dashoffset="420"/>
    <text class="vis-tag" x="62" y="22" font-size="9">START</text>
    <text class="vis-tag" x="218" y="208" font-size="9">SOLVED</text>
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
  tensorflow: `<path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4z"/><path d="M12 7v9M12 7l4.6 2.6M12 11.6l3.4 2"/>`,
  tailwind: `<path d="M3.2 11.2c1-3.4 3-5.1 6.2-5.1 4.7 0 5.3 3.4 7.7 4 1.6.4 3-.2 4.2-1.8-1 3.4-3 5.1-6.2 5.1-4.7 0-5.3-3.4-7.7-4-1.6-.4-3 .2-4.2 1.8z"/><path d="M3.2 17.8c1-3.4 3-5.1 6.2-5.1"/>`,
  angular: `<path d="M12 2.6 3.6 5.6 4.9 17 12 21.4 19.1 17l1.3-11.4z"/><path d="M8.4 15.4 12 6.6l3.6 8.8M9.8 12.9h4.4"/>`,
  docker: `<path d="M4 13.5h14.5c1.4 0 2.3-.9 2.6-2.4-1-.6-2.1-.7-3.2-.2"/><rect x="5.2" y="9.8" width="3" height="3"/><rect x="9" y="9.8" width="3" height="3"/><rect x="12.8" y="9.8" width="3" height="3"/><rect x="9" y="6.3" width="3" height="3"/><path d="M4 13.5c0 4 2.6 6.2 6.6 6.2 4.8 0 8.4-2.3 9.9-6.6"/>`,
  vercel: `<path d="M12 4.2 21 19.8H3z"/>`,
  java: `<path d="M9.4 3.2c-2.2 2 1.6 3.2 1.6 5 0 .9-.6 1.6-1.4 2.2"/><path d="M6.6 12.6c-1.6.7-2.4 1.6-2.4 2.5 0 2 3.6 3 7.8 3s7.8-1 7.8-3c0-1-1-1.9-2.8-2.6"/><path d="M8.4 16.4c-.8.3-1.2.7-1.2 1.1 0 1.2 2.6 1.9 5.8 1.9"/>`,
  'github-actions': `<circle cx="12" cy="12" r="8.6"/><path d="M10.2 8.6 15 12l-4.8 3.4z"/>`,
  c: `<path d="M17 8.2a6.2 6.2 0 1 0 0 7.6"/>`,
  'c-sharp': `<path d="M14.2 8.6a5.4 5.4 0 1 0 0 6.8"/><path d="M17.6 8.6 17 15.4M20.2 8.6l-.6 6.8M16.4 10.6h4.4M16.1 13.4h4.4"/>`,
}

/** Every key in MARKS, for the vocabulary test in tests/tools.spec.ts. */
export const MARKS_KEYS: string[] = Object.keys(MARKS)

/**
 * Canonical tool name -> MARKS key, for the names a lowercase of the display
 * string cannot reach. 'RAG / LLMs' is the one that matters: without it the
 * canonical rename would drop the only mark FloraSense's chip ever had.
 *
 * This lives here, beside MARKS, rather than in tools.ts: tools.ts imports
 * PROJECT_ENTRIES from this module, so importing back would make a cycle and
 * leave PROJECT_ENTRIES in TDZ while tools.ts builds WORK. tools.ts re-exports
 * it instead.
 */
export const MARK_KEY: Record<string, string> = {
  'RAG / LLMs': 'rag',
  'C#': 'c-sharp',
  C: 'c',
  Java: 'java',
  TensorFlow: 'tensorflow',
  Tailwind: 'tailwind',
  Angular: 'angular',
  Docker: 'docker',
  Vercel: 'vercel',
  'GitHub Actions': 'github-actions',
}

const FALLBACK = `<rect x="4" y="4" width="16" height="16"/><path d="M9 9h6v6H9z"/>`

export function techMark(name: string): string {
  const key = MARK_KEY[name] ?? name.toLowerCase()
  return `<svg viewBox="0 0 24 24" ${V} stroke-width="1.3" aria-hidden="true">${MARKS[key] ?? FALLBACK}</svg>`
}
