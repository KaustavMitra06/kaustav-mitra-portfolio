import { expect, test } from '@playwright/test'
import { duration, label, pct, span, toYear, YEARS } from '../src/axis'

/**
 * Pure date maths, tested without a browser. One scale, exported once, so the
 * bars, the gridlines, the today-marker and the course ruler cannot disagree.
 */

test('pct places a month on the 2022–2029 scale', () => {
  expect(pct('2022-01')).toBeCloseTo(0, 3)
  expect(pct('2029-01')).toBeCloseTo(100, 3)
  expect(pct('2024-10')).toBeCloseTo(((2024 + 9 / 12) - 2022) / 7 * 100, 3)
})

test('duration counts whole months, not rounded years', () => {
  expect(duration('2022-01', '2026-12')).toBe('4 yrs 11 mos')
  expect(duration('2024-10', '2026-12')).toBe('2 yrs 2 mos')
  expect(duration('2024-08', '2028-05')).toBe('3 yrs 9 mos')
  expect(duration('2026-11', '2026-12')).toBe('1 mo')
  expect(duration('2025-01', '2026-01')).toBe('1 yr')
})

test('a span never has negative width, even past its own end', () => {
  const s = span('2030-01', '2029-01')
  expect(s.width).toBeGreaterThan(0)
  expect(duration('2030-01', '2029-01')).toBe('1 mo')
})

test('an open span is flagged and ends at today', () => {
  expect(span('2022-01', null).open).toBe(true)
  expect(span('2024-08', '2028-05').open).toBe(false)
})

test('YEARS covers the scale', () => {
  expect(YEARS[0]).toBe(2022)
  expect(YEARS).toHaveLength(7)
})

test('label is a readable month', () => {
  expect(label('2024-10')).toBe('Oct 2024')
})

test('toYear is fractional by month', () => {
  expect(toYear('2024-07')).toBeCloseTo(2024.5, 3)
})

test('the scale clamps, so a date past its end cannot overflow the plot', () => {
  // AXIS_TO is 2029. Once the clock passes it, an open-ended role would
  // otherwise emit width: 107% and push the bar out of its own track.
  expect(pct('2030-06')).toBe(100)
  expect(pct('2020-01')).toBe(0)
  const s = span('2028-01', '2031-01')
  expect(s.left + s.width).toBeLessThanOrEqual(100)
  const open = span('2022-01', '2031-01')
  expect(open.left + open.width).toBeLessThanOrEqual(100)
})
