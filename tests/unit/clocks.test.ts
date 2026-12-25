import { describe, expect, test } from 'vitest'
import { motion } from '../../tokens/generated/tokens.ts'
import { createClocks } from '../../src/universe/logic/clocks.ts'
import { heliocentric, moonFromSun } from '../../src/universe/logic/ephemeris.ts'

// data-model.md › Clocks (D-085): one date, two rates.
const START = Date.parse('2026-12-23T12:00:00Z')
const DAY = 864e5
const run = (seconds: number, reduced = false) => {
  const clocks = createClocks(START)
  for (let t = 0; t < seconds * 60; t++) clocks.step(1 / 60, reduced)
  return clocks
}

describe('clocks', () => {
  test('start on the visit’s date', () => {
    const clocks = createClocks(START)
    expect(clocks.start).toBe(START)
    expect(clocks.flown).toBe(0)
    expect(clocks.planetDate).toBe(START)
    expect(clocks.localDate).toBe(START)
  })

  test('Mercury goes round once in clocks.mercury seconds', () => {
    const clocks = run(motion.clocks.mercury)
    expect((clocks.planetDate - START) / DAY).toBeCloseTo(87.969, 2)
    const turn =
      heliocentric('mercury', clocks.planetDate).longitude -
      heliocentric('mercury', START).longitude
    expect(Math.cos(turn)).toBeCloseTo(1, 4)
  })

  test('the station goes round once in clocks.station seconds', () => {
    const clocks = run(motion.clocks.station)
    expect((clocks.localDate - START) / 60e3).toBeCloseTo(92.7, 2)
  })

  test('a pause (no steps) adds nothing, however long it lasts', () => {
    const clocks = run(5)
    const { flown, planetDate } = clocks
    clocks.step(0, false)
    expect(clocks.flown).toBe(flown)
    expect(clocks.planetDate).toBe(planetDate)
  })

  test('reduced motion slows both rates by orbits.reduced', () => {
    const full = run(10)
    const calm = run(10, true)
    for (const key of ['planetDate', 'localDate'] as const)
      expect((calm[key] - START) / (full[key] - START)).toBeCloseTo(motion.orbits.reduced, 6)
  })

  test('the Moon’s phase and the time of day stay right after half a year of planets', () => {
    // Four minutes of flight: Earth has gone half way round, the local clock ran about 9 hours.
    const clocks = run(240)
    expect((clocks.planetDate - START) / DAY).toBeGreaterThan(170)
    expect((clocks.localDate - START) / DAY).toBeLessThan(0.5)
    const drift = moonFromSun(clocks.localDate) - moonFromSun(START)
    expect(Math.abs(Math.atan2(Math.sin(drift), Math.cos(drift)))).toBeLessThan(0.12)
  })
})
