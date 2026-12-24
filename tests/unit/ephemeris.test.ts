import { describe, expect, test } from 'vitest'
import {
  AU_RANGE,
  ELEMENTS,
  heliocentric,
  moonFromSun,
  solveKepler,
  type PlanetId,
} from '../../src/universe/logic/ephemeris.ts'

// research R2: NASA JPL Horizons, heliocentric longitude, ecliptic J2000, degrees.
const DATES = ['2010-06-15', '2026-12-23', '2027-07-01', '2030-01-01', '2050-01-01'] as const
const HORIZONS: Record<PlanetId, readonly number[]> = {
  mercury: [15.7, 253.6, 293.6, 102.7, 123.8],
  venus: [178.7, 126.9, 70.7, 96.9, 281.2],
  earth: [263.7, 90.8, 278.6, 100.2, 100.1],
  mars: [189.7, 124.5, 209.1, 337.8, 198.1],
  jupiter: [349.3, 137.7, 152.6, 222.2, 117.1],
  saturn: [184.0, 13.6, 20.2, 52.9, 298.5],
  uranus: [357.4, 63.6, 65.8, 76.4, 167.1],
  neptune: [326.7, 3.2, 4.3, 9.8, 54.3],
  pluto: [273.9, 304.6, 305.4, 309.5, 338.0],
}
const MOON = [33.8, 164.9, 316.9, 317.8, 97.9]

const at = (day: string) => Date.parse(`${day}T00:00:00Z`)
const degrees = (radians: number) => (radians * 180) / Math.PI
/** The smallest angle between two directions, in degrees. */
const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180)
const ids = Object.keys(HORIZONS) as PlanetId[]

describe('heliocentric (FR-003, SC-001)', () => {
  for (const id of ids)
    test(`${id} is where NASA's tables put it on five dates`, () => {
      // 2° is the promise; the eight planets keep 0.5°, so a wrong element is caught.
      const limit = id === 'pluto' ? 2 : 0.5
      DATES.forEach((day, i) => {
        const { longitude } = heliocentric(id, at(day))
        expect(apart(degrees(longitude), HORIZONS[id][i]!), `${id} on ${day}`).toBeLessThan(limit)
      })
    })

  test('the distance stays between perihelion and aphelion, and reaches both', () => {
    for (const id of ids) {
      const [near, far] = AU_RANGE(id)
      let min = Infinity
      let max = 0
      // One whole orbit in 400 steps.
      const period = (36525 * 360) / ELEMENTS[id][1]
      for (let k = 0; k <= 400; k++) {
        const { distance } = heliocentric(id, at('2026-12-23') + (k / 400) * period * 864e5)
        min = Math.min(min, distance)
        max = Math.max(max, distance)
      }
      expect(min, id).toBeGreaterThanOrEqual(near - 1e-9)
      expect(max, id).toBeLessThanOrEqual(far + 1e-9)
      expect(min, id).toBeCloseTo(near, 2)
      expect(max, id).toBeCloseTo(far, 2)
    }
  })

  test('any date gives finite numbers', () => {
    for (const day of ['1970-01-01', '2100-12-31'])
      for (const id of ids) {
        const { longitude, distance } = heliocentric(id, at(day))
        expect(Number.isFinite(longitude) && Number.isFinite(distance), `${id} ${day}`).toBe(true)
      }
  })
})

describe('solveKepler', () => {
  test('solves E − e·sin E = M, also for the comet’s long ellipse', () => {
    for (const e of [0, 0.2, 0.965])
      for (let m = -3.1; m <= 3.1; m += 0.31) {
        const E = solveKepler(m, e)
        expect(E - e * Math.sin(E), `e ${e}, M ${m}`).toBeCloseTo(m, 8)
      }
  })
})

describe('moonFromSun', () => {
  test('the Moon is as far east of the sun as in the tables, within a day (12°)', () => {
    DATES.forEach((day, i) =>
      expect(apart(degrees(moonFromSun(at(day))), MOON[i]!), day).toBeLessThan(12),
    )
  })
})
