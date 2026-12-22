import { describe, expect, test } from 'vitest'
import { canEnter, decideStart, type StartInput } from '../../src/state/start-decision.ts'

// data-model.md › Start decision (FR-002, FR-003, FR-021, D-058, D-059).
const base: StartInput = {
  route: '/',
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

  test('every page but the home page offers the universe (FR-003)', () => {
    expect(decide({ route: '/about' })).toBe('offer')
    expect(decide({ route: '/projects/project-1', remembered: 'universe' })).toBe('offer')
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

  test('the lowest usable tier still starts', () => {
    expect(decide({ tier: 'low' })).toBe('start')
  })

  test('the device check must have run unless plain view is remembered', () => {
    expect(() => decide({ tier: null })).toThrow(/device check/)
  })
})

describe('"Enter the universe" (data-model.md › Start decision, the paragraph under the table)', () => {
  test('starts the universe whatever the table says, unless the tier is none', () => {
    expect(canEnter('low')).toBe(true)
    expect(canEnter('high')).toBe(true)
    expect(canEnter('none')).toBe(false)
  })
})
