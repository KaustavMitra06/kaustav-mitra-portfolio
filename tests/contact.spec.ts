import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { ME } from '../src/data'

test('the card has a portrait on disk and the facts it prints', () => {
  expect(ME.portrait).toBe('/kaustav.jpg')
  expect(existsSync('public' + ME.portrait)).toBe(true)
  expect(ME.status).toEqual({ open: true, from: 'Summer 2027' })
  expect(ME.timezone).toBe('America/New_York')
  expect(ME.graduating).toBe('May 2028')
  expect(ME.seeking).toEqual(['Machine learning', 'Perception', 'Applied research', 'Full-stack'])
})

// Review Focus 5
test('the résumé it links to is a PDF that exists', () => {
  expect(ME.resume).toBe('/kaustav-mitra-resume.pdf')
  expect(existsSync('public' + ME.resume)).toBe(true)
  expect(readFileSync('public' + ME.resume).subarray(0, 5).toString()).toBe('%PDF-')
})
