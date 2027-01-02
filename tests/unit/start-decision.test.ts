import { describe, expect, test } from 'vitest'
import {
  canEnter,
  decideStart,
  fromThisSite,
  type StartInput,
} from '../../src/state/start-decision.ts'

// data-model.md › Start decision (FR-002, FR-003, FR-021, D-058, D-059).
const base: StartInput = {
  route: '/',
  arrivable: false,
  tier: 'medium',
  quickWebGL2: true,
  remembered: null,
  plainThisVisit: false,
  failedThisVisit: false,
  constrained: false,
}
const decide = (change: Partial<StartInput>) => decideStart({ ...base, ...change })

describe('start decision (data-model.md › Start decision)', () => {
  test('tier none → unavailable, on any route and with any choice', () => {
    expect(decide({ tier: 'none' })).toBe('unavailable')
    expect(decide({ tier: 'none', route: '/about' })).toBe('unavailable')
    expect(decide({ tier: 'none', remembered: 'universe' })).toBe('unavailable')
  })

  test('plain view remembered: no device check; the quick WebGL2 check decides (row 2, FR-021)', () => {
    expect(decide({ remembered: 'plain', tier: null, quickWebGL2: true })).toBe('offer')
    expect(decide({ remembered: 'plain', tier: null, quickWebGL2: false })).toBe('unavailable')
    expect(decide({ remembered: 'plain', tier: null, route: '/about' })).toBe('offer')
  })

  test('a page that is no place in the System offers the universe (FR-003, routes.md rule 24)', () => {
    expect(decide({ route: '/colophon' })).toBe('offer')
    expect(decide({ route: '/colophon', remembered: 'universe' })).toBe('offer')
  })

  test('"continue in plain view" or a failure this visit → offer on the home page (D-058)', () => {
    expect(decide({ plainThisVisit: true })).toBe('offer')
    expect(decide({ failedThisVisit: true })).toBe('offer')
    expect(decide({ failedThisVisit: true, remembered: 'universe' })).toBe('offer')
  })

  test('the universe remembered → start, even with data saver or a slow connection (D-059)', () => {
    expect(decide({ remembered: 'universe' })).toBe('start')
    expect(decide({ remembered: 'universe', constrained: true })).toBe('start')
  })

  test('no choice yet → start, unless data saver or a slow connection → offer (FR-002)', () => {
    expect(decide({})).toBe('start')
    expect(decide({ constrained: true })).toBe('offer')
  })

  test('a place’s own address arrives there, under the home page’s conditions (rules 21, 22)', () => {
    const at = (change: Partial<StartInput>) =>
      decide({ route: '/projects/project-1', arrivable: true, ...change })
    expect(at({})).toBe('arrive')
    expect(at({ route: '/system' })).toBe('arrive')
    expect(at({ route: '/sky' })).toBe('arrive')
    expect(at({ remembered: 'universe', constrained: true })).toBe('arrive')
    expect(at({ constrained: true })).toBe('offer')
    expect(at({ plainThisVisit: true })).toBe('offer')
    expect(at({ failedThisVisit: true, remembered: 'universe' })).toBe('offer')
    expect(at({ remembered: 'plain', tier: null })).toBe('offer')
    expect(at({ tier: 'none' })).toBe('unavailable')
  })

  test('the lowest usable tier still starts', () => {
    expect(decide({ tier: 'low' })).toBe('start')
  })

  test('the device check must have run unless plain view is remembered', () => {
    expect(() => decide({ tier: null })).toThrow(/device check/)
  })
})

describe('a wrong address (feature 011, not-found.md N1 and N3)', () => {
  const ORIGIN = 'https://example.com'
  test('a page of this site as the referrer: the page stays plain', () => {
    expect(fromThisSite('https://example.com/about', ORIGIN)).toBe(true)
    expect(fromThisSite('https://example.com/', ORIGIN)).toBe(true)
  })
  test('another site, a look-alike or nothing: it may print in', () => {
    for (const referrer of ['', 'https://other.com/', 'https://example.com.evil.net/', 'nonsense'])
      expect(fromThisSite(referrer, ORIGIN), referrer).toBe(false)
  })
})

describe('"Enter the universe" (data-model.md › Start decision, the paragraph under the table)', () => {
  test('starts the universe whatever the table says, unless the tier is none', () => {
    expect(canEnter('low')).toBe(true)
    expect(canEnter('high')).toBe(true)
    expect(canEnter('none')).toBe(false)
  })
})
