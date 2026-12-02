import type { IconName } from './icons'

export const ME = {
  name: 'Kaustav Mitra',
  role: 'AI / ML Engineer',
  eyebrow: 'Kaustav Mitra · AI / ML · Cornell 2028',
  headline: ['Built by', 'the things', 'I Love'],
  email: 'km992@cornell.edu',
  github: 'https://github.com/KaustavMitra06',
  linkedin: 'https://linkedin.com/in/kaustavxmitra',
  location: 'Woodinville, Washington',

  /**
   * The facts section 05's card prints. They live here rather than in the
   * markup so the card states nothing that is not data, and so a test can
   * read the claim and the page's rendering of it from the same place.
   */
  /**
   * Bare filenames, not root-absolute paths. `vite.config.ts` sets
   * `base: './'` so the built site works from a subpath; a leading slash
   * would 404 the portrait and the résumé the moment it is served from
   * anywhere but a domain root. `contact.ts` prefixes `BASE_URL`, and this
   * module stays free of `import.meta`, which the Node-side tests cannot
   * evaluate.
   */
  portrait: 'kaustav.jpg',
  status: { open: true, from: 'Summer 2027' },
  seeking: ['Machine learning', 'Software engineering', 'Perception', 'Applied research', 'Full-stack'],
  /**
   * Deliberately NOT `location`'s zone. Woodinville is home; he is at Cornell
   * during term, so the hour worth showing a recruiter is Eastern. The card
   * labels the two apart ("Home" against "His time now") rather than calling
   * one the other's local time, which would read as a contradiction.
   */
  timezone: 'America/New_York',
  graduating: 'May 2028',
  /**
   * Annotated, not inferred: `as const` would narrow this to its literal and
   * make the "no résumé" branch in `contact.ts` unreachable code. Clearing it
   * to `undefined` must remove the button and change nothing else.
   */
  resume: 'kaustav-mitra-resume.pdf' as string | undefined,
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



export const SKILLS: { group: string; items: string[] }[] = [
  { group: 'Languages', items: ['Python', 'TypeScript', 'Java', 'C', 'C#', 'OCaml'] },
  { group: 'Machine Learning', items: ['PyTorch', 'TensorFlow', 'CLIP', 'MediaPipe', 'RAG / LLMs', 'SVD'] },
  { group: 'Web', items: ['React', 'Next.js', 'Angular', 'Flask', 'Tailwind', 'Recharts', 'OAuth'] },
  { group: 'Platform', items: ['GitHub', 'GitHub Actions', 'Vitest', 'Vercel', 'Cloudflare', 'Docker', 'IndexedDB', 'ROS'] },
]

export const AWARDS = [
  'AP Scholar with Distinction',
  'Commended National Merit Scholar',
  "President's Volunteer Service Award · Bronze",
]
