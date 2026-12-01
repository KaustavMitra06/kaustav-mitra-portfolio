import type { IconName } from './icons'

export const ME = {
  name: 'Kaustav Mitra',
  role: 'AI / ML Engineer',
  eyebrow: 'Kaustav Mitra · AI / ML · Cornell 2028',
  headline: ['Built by', 'the things', 'I Love'],
  email: 'km992@cornell.edu',
  github: 'https://github.com/KaustavMitra06',
  linkedin: 'https://linkedin.com/in/kaustavxmitra',
  location: 'Ithaca, New York',
} as const

/**
 * One agent per thing, paired 1:1 — the Saxophone agent carries the music, the
 * Goalkeeper agent carries the gloves. That pairing is the whole idea: the
 * build sequence is the parts of him putting the things he loves on the table.
 *
 * `area` is a CSS grid-area (rowStart/colStart/rowEnd/colEnd). The seven tiles
 * tile a 6×6 grid exactly, with no gaps and no overlaps — see tests.
 *
 * Descriptions are all within a few characters of each other so the note block
 * never jumps as you move between tiles.
 */
export interface Thing {
  agent: string
  color: string
  label: string
  icon: IconName
  area: [number, number, number, number]
  note: string
}

export const THINGS: Thing[] = [
  {
    agent: 'PyTorch', color: '#9AE6B4', label: 'The Terminal · 2 A.M.', icon: 'terminal', area: [1, 1, 4, 4],
    note: 'Six things I love, and then this — the desk where all of them turn into something that runs. <b>The ocean is a hostile dataset.</b>',
  },
  {
    agent: 'Saxophone', color: '#FFB300', label: 'Music', icon: 'music', area: [1, 4, 3, 7],
    note: 'Jazz taught me phrasing — that <b>when</b> a note lands matters more than the note itself. It is the only reason I care about latency.',
  },
  {
    agent: 'Goalkeeper', color: '#FF3D00', label: 'Keeper Gloves', icon: 'glove', area: [3, 4, 5, 6],
    note: 'Nine years in goal taught me to read a shot before it is taken, and to be <b>completely calm</b> about being the last line of defence.',
  },
  {
    agent: 'Lifting', color: '#7FD1AE', label: 'The Barbell', icon: 'barbell', area: [3, 6, 5, 7],
    note: 'Progressive overload is the most honest feedback loop I know. <b>The weight does not care</b> how you felt about the set you just did.',
  },
  {
    agent: 'One Piece', color: '#C792EA', label: 'The Straw Hat', icon: 'strawHat', area: [4, 1, 7, 4],
    note: 'Twenty-five years of one story, and it is still about a crew. <b>I have learned more about leading from Luffy</b> than from any book.',
  },
  {
    agent: 'Formula 1', color: '#6AA8FF', label: 'Formula One', icon: 'formulaOne', area: [5, 4, 7, 6],
    note: 'Fourteen hundred sensors, two seconds in the pits, a season settled by tenths. <b>Engineering turned into a spectator sport.</b>',
  },
  {
    agent: 'Red Cross', color: '#FF6F91', label: 'The Red Cross', icon: 'redCross', area: [5, 6, 7, 7],
    note: 'Vice chair of a youth council and president of a club. <b>Most of the work was listening</b>, then making somebody else effective.',
  },
]

/** What the crew says to each other while they are working out the layout. */
export const CHATTER = [
  'lock it to the grid', 'same gutter everywhere', 'no angles', 'terminal takes the corner',
  'straw hat bottom left', 'snap', 'neat',
]

export interface Project {
  agent: string
  color: string
  /** Drawn on the deck plate. Swap for a real screenshot when there is one. */
  icon: IconName
  index: string
  title: string
  blurb: string
  tags: string[]
  metric: string
  metricLabel: string
  href: string
}

export const PROJECTS: Project[] = [
  {
    agent: 'PyTorch', color: '#9AE6B4', icon: 'signal', index: '01 / Research',
    title: 'ASL Interpreter + Avatar',
    blurb: 'A CLIP-fused transformer reads 100 signs from video, and an avatar signs the reply back. Speech in, signing out, both directions.',
    tags: ['PyTorch', 'CLIP', 'MediaPipe', 'Transformers'],
    metric: '0.80', metricLabel: 'top-1 · MSASL100',
    href: 'https://github.com/KaustavMitra06',
  },
  {
    agent: 'Workers', color: '#6AA8FF', icon: 'cards', index: '02 / Product',
    title: 'Buzzer',
    blurb: 'A study app that grades what you meant rather than what you typed. Offline-first on IndexedDB, tested with Vitest, shipped on Cloudflare Workers.',
    tags: ['React', 'IndexedDB', 'Vitest', 'Workers'],
    metric: 'Offline', metricLabel: 'first, by design',
    href: 'https://buzzer.dhamakoders.workers.dev/',
  },
  {
    agent: 'Retrieval', color: '#FFB300', icon: 'bloom', index: '03 / Retrieval',
    title: 'FloraSense',
    blurb: 'SVD and TF-IDF over a flower corpus with an LLM layer for language, and a 3D viewer that assembles the arrangement it found.',
    tags: ['Flask', 'SVD', 'TF-IDF', 'RAG'],
    metric: 'CS 4300', metricLabel: 'Cornell · showcased',
    href: 'https://florasense.4300showcase.infosci.cornell.edu/',
  },
  {
    agent: 'Taste', color: '#FF6F91', icon: 'chart', index: '04 / Data',
    title: 'Spotify Visualizer',
    blurb: 'Your own listening charted across time, with a recommendation chat that argues for what you should hear next.',
    tags: ['Next.js', 'TypeScript', 'OAuth', 'Recharts'],
    metric: 'Live', metricLabel: 'on Vercel',
    href: 'https://spotify-data-visualizer-gamma.vercel.app/dashboard',
  },
]

export interface Role {
  no: string
  position: string
  org: string
  detail: string
  when: string
}

/** The résumé as a five-a-side team sheet — he keeps goal and captains a side. */
export const ROSTER: Role[] = [
  { no: '1', position: 'GK', org: 'Kaustav Mitra', detail: 'Goalkeeper · Club Captain', when: 'Nine seasons' },
  { no: '4', position: 'CB', org: 'Cornell AutoBoat', detail: 'AI Software Engineer · perception', when: 'Oct 2024 →' },
  { no: '5', position: 'CB', org: 'UW DAIS · DeepTracer', detail: 'Senior Developer', when: 'Jan 2022 →' },
  { no: '8', position: 'CM', org: 'ASL Interpreter', detail: '0.80 top-1 on MSASL100', when: '2025 →' },
  { no: '10', position: 'AM', org: 'American Red Cross', detail: 'NW Youth Council Vice Chair', when: '2022 →' },
  { no: '9', position: 'ST', org: 'Cornell University', detail: 'Computer Science', when: 'Class of 2028' },
]

export const SKILLS: { group: string; items: string[] }[] = [
  { group: 'Languages', items: ['Python', 'TypeScript', 'Java', 'C', 'C#', 'OCaml'] },
  { group: 'Machine Learning', items: ['PyTorch', 'TensorFlow', 'CLIP', 'MediaPipe', 'RAG / LLMs'] },
  { group: 'Web', items: ['React', 'Next.js', 'Angular', 'Flask', 'Tailwind', 'Vite'] },
  { group: 'Platform', items: ['Vercel', 'Cloudflare', 'Docker', 'GitHub Actions'] },
]

export const AWARDS = [
  'AP Scholar with Distinction',
  'Commended National Merit Scholar',
  "President's Volunteer Service Award · Bronze",
]
