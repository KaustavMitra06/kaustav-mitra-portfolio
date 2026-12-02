import { expect, test } from '@playwright/test'
import { EDUCATION, LEADERSHIP, ROLES, TERMS } from '../src/career'

/**
 * These guard the facts, not the layout. Every claim here traces to something
 * Kaustav wrote; the point of the tests is that nothing drifts or gets invented.
 */

test('the chart carries exactly the two engineering roles, both open', () => {
  expect(ROLES.map((r) => r.id)).toEqual(['autoboat', 'deeptracer'])
  expect(ROLES.every((r) => r.to === null)).toBe(true)
})

test('the degree is a B.A. with both minors', () => {
  expect(EDUCATION.degree).toBe('B.A. Computer Science')
  expect(EDUCATION.minors).toHaveLength(2)
  expect(EDUCATION.minors.join(' ')).toContain('Artificial Intelligence')
  expect(EDUCATION.minors.join(' ')).toContain('Applied Economics')
})

test('the RoboBoat placement rides on AutoBoat, not the awards strip', () => {
  expect(ROLES[0]!.result).toContain('RoboBoat 2026')
})

test('five terms, 28 courses, no invented titles', () => {
  expect(TERMS).toHaveLength(5)
  const all = TERMS.flatMap((t) => t.courses)
  expect(all).toHaveLength(28)
  for (const c of all) expect(c.code ?? c.name).toBeTruthy()
  const untitled = ['ASIAN 2211', 'INFO 1260', 'PE 1300', 'MUSIC 1101', 'NS 2470', 'ASIAN 4377', 'ASTRO 2201', 'INFO 4505']
  for (const code of untitled) {
    const c = all.find((x) => x.code === code)
    expect(c, code).toBeTruthy()
    expect(c!.name ?? '').toBe('')
  }
})

test('leadership includes the nine seasons in goal, and names both clubs', () => {
  expect(LEADERSHIP).toHaveLength(3)
  expect(JSON.stringify(LEADERSHIP)).toMatch(/Goalkeeper/)
  // "Club Soccer" was a placeholder standing in for the real clubs. Both are
  // named now, and nothing here may quietly go back to a generic label.
  const goal = LEADERSHIP.find((l) => l.role.includes('Goalkeeper'))!
  expect(goal.org).toBe('Lake Washington Premiere FC · CrossFire')
  expect(JSON.stringify(LEADERSHIP)).not.toMatch(/Club Soccer/)
})
