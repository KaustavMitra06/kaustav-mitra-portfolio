/**
 * The record. Third person, British spelling, and nothing in here is inferred:
 * every sentence traces to something Kaustav wrote, and courses he gave without
 * a title keep no title rather than acquiring a plausible one.
 */

export interface Span {
  id: string
  org: string
  role: string
  /** One line, visible before the row is opened. */
  lede: string
  /** Revealed on expand. */
  body: string[]
  /** A single hard result, if there is one. */
  result?: string
  /** Only for a role that is not also a Selected Work entry — the skill graph
   *  sources AutoBoat from its project entry, so only DeepTracer needs this. */
  tech?: string[]
  /** Inclusive month, 'YYYY-MM'. */
  from: string
  /** null means it is still running. */
  to: string | null
}

/** The chart carries work only. The degree has its own section. */
export const ROLES: Span[] = [
  {
    id: 'autoboat',
    org: 'Cornell AutoBoat',
    role: 'AI Software Engineer',
    lede: 'Autonomous navigation for an unmanned surface vessel.',
    body: [
      'One of three members of the AI subteam, working in Python on path planning, obstacle avoidance and intelligent navigation for a boat that competes in the international RoboBoat competition.',
      'His main contribution so far is convex-hull-based obstacle avoidance, integrated with the vessel’s control systems and proven out through simulation, iterative testing and work alongside the other engineering subteams.',
      'This semester he has been on the water-gun and skee-ball tasks, which has put him next to the robotics subteam and taught him their half of the build.',
    ],
    result: '5th globally · 1st among U.S. teams — RoboBoat 2026',
    from: '2024-10',
    to: null,
  },
  {
    id: 'deeptracer',
    org: 'UW DAIS · DeepTracer',
    role: 'Senior Developer',
    lede: 'Computational methods and AI applied to structural biology.',
    body: [
      'At the University of Washington’s Data Analysis and Intelligent Systems group he writes Python research tooling, and builds the interactive interfaces — TypeScript and Angular — that scientists use to analyse and interpret ligand-binding predictions from Cryo-EM data.',
      'He has contributed to published research on candidate ligand generation, and to computational workflows the lab runs on.',
      'He was selected for a 20-member generative-AI research initiative, where he worked on early technical planning and collaborative development practice.',
    ],
    tech: ['Python', 'TypeScript', 'Angular', 'Java', 'GitHub'],
    from: '2022-01',
    to: null,
  },
]

export const EDUCATION = {
  degree: 'B.A. Computer Science',
  school: 'Cornell University',
  from: '2024-08',
  to: '2028-05',
  minors: ['Artificial Intelligence', 'Applied Economics & Management'],
  body: [
    'His interests sit where software engineering, machine learning and genuinely useful products meet. Coursework across data structures and algorithms, AI, machine learning, computer organisation and mathematics has given him the theory and the practice together.',
    'Outside the classroom he has pushed the same ideas through engineering teams, scientific research and independent projects — computer vision, generative AI, recommendation systems, full-stack.',
    'He is most interested in AI applied to scientific discovery, to autonomous systems, and to products that make a tangible difference.',
  ],
}

export interface Term {
  term: string
  courses: { code?: string; name?: string }[]
}

export const TERMS: Term[] = [
  {
    term: 'Fall 2024',
    courses: [
      { code: 'CS 2110', name: 'Object-Oriented Programming and Data Structures' },
      { code: 'MATH 2940', name: 'Linear Algebra for Engineers' },
      { code: 'ASIAN 2211' },
      { name: 'First-Year Writing Seminar' },
      { name: 'Music elective' },
      { code: 'PE 1300' },
      { name: 'Advising' },
    ],
  },
  {
    term: 'Spring 2025',
    courses: [
      { code: 'CS 3410', name: 'Computer System Organization and Programming' },
      { code: 'INFO 1260' },
      { name: 'First-Year Writing Seminar' },
      { name: 'Music elective' },
    ],
  },
  {
    term: 'Fall 2025',
    courses: [
      { code: 'CS 3110', name: 'Functional Programming and Data Structures' },
      { code: 'CS 2800', name: 'Mathematical Foundations of Computing' },
      { code: 'ECON 1110', name: 'Introductory Microeconomics' },
      { code: 'MUSIC 1101' },
      { code: 'NS 2470' },
    ],
  },
  {
    term: 'Spring 2026',
    courses: [
      { code: 'CS 3780', name: 'Introduction to Machine Learning' },
      { code: 'CS 3700', name: 'Foundations of AI Reasoning and Decision-Making' },
      { code: 'CS 4300', name: 'Language and Information' },
      { code: 'AEM 4140', name: 'Behavioral Economics and Managerial Decisions' },
      { code: 'ASIAN 4377' },
      { code: 'ASTRO 2201' },
      { code: 'ANTHR 2400', name: 'Cultural Diversity and Contemporary Issues' },
    ],
  },
  {
    term: 'Fall 2026',
    courses: [
      { code: 'CS 4820', name: 'Introduction to Analysis of Algorithms' },
      { code: 'CS 4320', name: 'Introduction to Database Systems' },
      { code: 'CS 4750', name: 'Foundations of Robotics' },
      { code: 'AEM 2600', name: 'Managerial Economics' },
      { code: 'INFO 4505' },
    ],
  },
]

/**
 * Nine seasons in goal is not new — the hero has always said it.
 *
 * Both clubs are named rather than split into two rows, because the nine
 * seasons and the captaincy span them and nothing on record says which club
 * he captained. Splitting the row would force that detail to be invented.
 */
export const LEADERSHIP: { org: string; role: string }[] = [
  { org: 'American Red Cross', role: 'NW Youth Council Vice Chair' },
  { org: 'American Red Cross Club', role: 'President' },
  { org: 'Lake Washington Premiere FC · CrossFire', role: 'Goalkeeper · Captain, nine seasons' },
]
