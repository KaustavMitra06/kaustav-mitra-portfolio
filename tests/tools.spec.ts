import { expect, test } from '@playwright/test'
import { MARKS_KEYS, PROJECT_ENTRIES } from '../src/projects'
import { GROUPS, MARK_KEY, TOOLS, UNIVERSAL, WIRES, WORK, colourOf, groupOf, toolId, toolsOf, usedIn } from '../src/tools'
import { ROLES } from '../src/career'
import { SKILLS } from '../src/data'

/**
 * These guard the content, not the layout. Every wire the graph draws has to
 * trace back to one of these arrays, so a drift here is a false claim on the
 * page rather than a cosmetic bug.
 */

test('every project carries a slug, unique and URL-safe', () => {
  const slugs = PROJECT_ENTRIES.map((p) => p.slug)
  expect(slugs).toEqual(['asl', 'buzzer', 'florasense', 'spotify', 'autoboat', 'maze'])
  for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/)
})

test('the corrected facts are on the projects, and nothing was invented', () => {
  const by = (t: string) => PROJECT_ENTRIES.find((p) => p.slug === t)!.tech
  expect(by('asl')).toEqual(expect.arrayContaining(['TensorFlow', 'Tailwind', 'GitHub']))
  expect(by('buzzer')).toEqual(expect.arrayContaining(['GitHub Actions', 'Vitest', 'GitHub']))
  expect(by('spotify')).toEqual(expect.arrayContaining(['Vercel', 'Tailwind', 'GitHub']))
  expect(by('autoboat')).toEqual(expect.arrayContaining(['Docker', 'GitHub Actions', 'C', 'C#', 'GitHub']))
  // GitHub hosts all of it; GitHub Actions is only where CI was confirmed.
  expect(PROJECT_ENTRIES.every((p) => p.tech.includes('GitHub'))).toBe(true)
  expect(PROJECT_ENTRIES.filter((p) => p.tech.includes('GitHub Actions')).map((p) => p.slug))
    .toEqual(['buzzer', 'autoboat'])
  // Vite is only this site, so it is on none of the work.
  expect(PROJECT_ENTRIES.some((p) => p.tech.includes('Vite'))).toBe(false)
})

test('RAG is spelled one way everywhere', () => {
  const all = [...PROJECT_ENTRIES.flatMap((p) => p.tech), ...ROLES.flatMap((r) => r.tech ?? [])]
  expect(all).toContain('RAG / LLMs')
  expect(all).not.toContain('RAG')
})

test('only the DeepTracer role carries tech, and it includes Java', () => {
  const roles = Object.fromEntries(ROLES.map((r) => [r.id, r.tech]))
  expect(roles['autoboat']).toBeUndefined()
  expect(roles['deeptracer']).toEqual(['Python', 'TypeScript', 'Angular', 'Java', 'GitHub'])
})

test('the skills list is 27 tools in four groups, with no Vite claim', () => {
  expect(SKILLS.map((g) => g.group)).toEqual(['Languages', 'Machine Learning', 'Web', 'Platform'])
  const items = SKILLS.flatMap((g) => g.items)
  expect(items).toHaveLength(27)
  expect(new Set(items).size).toBe(27)
  expect(items).not.toContain('Vite')
  for (const t of ['IndexedDB', 'OAuth', 'Recharts', 'SVD', 'ROS', 'GitHub', 'Vitest']) {
    expect(items, t).toContain(t)
  }
  expect(SKILLS.find((g) => g.group === 'Machine Learning')!.items).toContain('SVD')
})

test('seven work nodes: six projects then the one role without a card', () => {
  expect(WORK).toHaveLength(7)
  expect(WORK.map((w) => w.slug)).toEqual(['asl', 'buzzer', 'florasense', 'spotify', 'autoboat', 'maze', 'deeptracer'])
  expect(WORK.filter((w) => w.kind === 'role').map((w) => w.slug)).toEqual(['deeptracer'])
  // AutoBoat is one node, sourced from the project entry, and clicks into section 01.
  expect(WORK.find((w) => w.slug === 'autoboat')!.href).toBe('#work/autoboat')
  expect(WORK.find((w) => w.slug === 'deeptracer')!.href).toBe('#experience')
  for (const w of WORK) expect(w.short.length, w.short).toBeLessThanOrEqual(10)
})

test('27 tools, 41 wires, every count derived from the data', () => {
  expect(TOOLS).toHaveLength(27)
  expect(WIRES).toBe(41)
  expect(TOOLS.reduce((n, t) => n + usedIn(t).length, 0)).toBe(WIRES)
  expect(WORK.reduce((n, w) => n + toolsOf(w.slug).length, 0)).toBe(WIRES)
})

test('no tool is listed without evidence, and no used tool is missing', () => {
  for (const t of TOOLS) expect(usedIn(t).length, t).toBeGreaterThan(0)
  const used = new Set(WORK.flatMap((w) => toolsOf(w.slug)))
  for (const t of used) expect(TOOLS, t).toContain(t)
})

test('every tool has a group and a palette colour — there is no ungrouped state', () => {
  const palette = ['#9AE6B4', '#6AA8FF', '#FFB300', '#FF6F91']
  for (const t of TOOLS) {
    expect(groupOf(t), t).toBeTruthy()
    expect(palette, t).toContain(colourOf(t))
  }
  expect(GROUPS.map((g) => g.group)).toEqual(['Languages', 'Machine Learning', 'Web', 'Platform'])
})

test('GitHub is the only universal, and it is on all seven', () => {
  expect(UNIVERSAL).toEqual(['GitHub'])
  expect(usedIn('GitHub')).toHaveLength(7)
  expect(usedIn('GitHub Actions').map((w) => w.slug)).toEqual(['buzzer', 'autoboat'])
})

test('awkward tool names survive being turned into ids', () => {
  for (const t of TOOLS) expect(toolId(t), t).toMatch(/^[a-z0-9-]+$/)
  expect(new Set(TOOLS.map(toolId)).size).toBe(TOOLS.length)
  expect(toolId('C#')).not.toBe(toolId('C'))
  expect(toolId('RAG / LLMs')).toMatch(/^[a-z0-9-]+$/)
  // Pinned exactly: Tasks 5 and 6 address rows by these ids.
  expect(toolId('Python')).toBe('python')
  expect(toolId('C')).toBe('c')
  expect(toolId('C#')).toBe('c-sharp')
  expect(toolId('RAG / LLMs')).toBe('rag-llms')
  expect(toolId('Next.js')).toBe('next-js')
  expect(toolId('GitHub Actions')).toBe('github-actions')
})

test('every tool that should have a mark resolves to a real MARKS key', () => {
  for (const [tool, key] of Object.entries(MARK_KEY)) {
    expect(TOOLS, tool).toContain(tool)
    expect(MARKS_KEYS, `${tool} -> ${key}`).toContain(key)
  }
  expect(MARK_KEY['RAG / LLMs']).toBe('rag')   // the rename must not drop the one mark that worked
})
