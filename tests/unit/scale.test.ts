import { describe, expect, test } from 'vitest'
import { AU_RANGE, ELEMENTS, type PlanetId } from '../../src/sky/ephemeris.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'
import { bodySize, distanceFromSun, MOON_SIZE, moonSize } from '../../src/universe/logic/scale.ts'

// data-model.md › Body, world-3d.md › Layout: one rule for distance, one for size (FR-002).
describe('distanceFromSun', () => {
  test('is 7 + 14.5 · ln(AU ÷ 0.2)', () => {
    expect(distanceFromSun(0.2)).toBeCloseTo(7)
    expect(distanceFromSun(1)).toBeCloseTo(30.337, 2)
  })

  test('keeps the planets in their real order, all inside the 100-unit edge', () => {
    const order = (Object.keys(ELEMENTS) as PlanetId[]).map((id) =>
      distanceFromSun(ELEMENTS[id][4]),
    )
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    for (const id of Object.keys(ELEMENTS) as PlanetId[])
      expect(distanceFromSun(AU_RANGE(id)[1]), id).toBeLessThan(100)
  })
})

test('the edge is the heliopause, 120 AU out (D-153)', () => {
  expect(distanceFromSun(120)).toBeCloseTo(LAYOUT.edge, 0)
})

describe('bodySize', () => {
  test('is (radius ÷ Earth’s) ^ 0.4, so the ranking is real', () => {
    expect(bodySize(1)).toBe(1)
    expect(bodySize(11.21)).toBeCloseTo(2.63, 2)
    expect(bodySize(0.413)).toBeGreaterThan(bodySize(0.383)) // Ganymede beats Mercury
  })

  test('the Moon is drawn 30 % smaller than the rule gives (D-084)', () => {
    expect(moonSize).toBeCloseTo(bodySize(0.273) * MOON_SIZE)
    expect(MOON_SIZE).toBe(0.7)
  })
})
