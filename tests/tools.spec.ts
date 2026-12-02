import { expect, test } from '@playwright/test'
import { PROJECT_ENTRIES } from '../src/projects'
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
