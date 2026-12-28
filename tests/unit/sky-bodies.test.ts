import {
  Body,
  Equator,
  Illumination,
  MakeTime,
  MoonPhase,
  Observer,
  RotateVector,
  Rotation_EQJ_HOR,
  Vector,
} from 'astronomy-engine'
import { describe, expect, test } from 'vitest'
import { moonAt, planetAt, PLANETS, sunAt, type PlanetName } from '../../src/sky/bodies.ts'
import {
  azAlt,
  between,
  direction,
  fromStars,
  onEquator,
  turned,
  type Spot,
  type Vec,
} from '../../src/sky/horizon.ts'
import { FROM_JPL } from '../fixtures/sky-horizons.ts'

// SC-001: three places at three times, 20 stars, the Moon and every planet within 1° of an independent
// calculation (the library astronomy-engine) and of NASA's own numbers; the lit part within 2 points.
const PLACES: [string, Spot][] = [
  ['Madrid', { lat: 40.42, lon: -3.7 }],
  ['La Paz', { lat: -16.5, lon: -68.15 }],
  ['Sydney', { lat: -33.87, lon: 151.21 }],
]
const TIMES = ['2026-12-28T21:00:00Z', '2027-06-15T04:30:00Z', '2032-03-01T12:00:00Z'].map((t) =>
  Date.parse(t),
)
const STARS = Array.from({ length: 20 }, (_, i) => [(i * 137.5) % 360, -85 + i * 8.9] as const)

const plain = ({ x, y, z }: { x: number; y: number; z: number }): Vec => [x, y, z]
const theirs = (name: 'Sun' | 'Moon' | PlanetName, time: number, { lat, lon }: Spot) => {
  const when = new Date(time)
  const from = new Observer(lat, lon, 0)
  const at = Equator(Body[name], when, from, false, true).vec
  return plain(RotateVector(Rotation_EQJ_HOR(when, from), at))
}
const ours = (name: 'Sun' | 'Moon' | PlanetName, time: number, spot: Spot) =>
  name === 'Sun'
    ? sunAt(time, spot)
    : name === 'Moon'
      ? moonAt(time, spot)
      : planetAt(name, time, spot)

describe.each(PLACES)('from %s', (_place, spot) => {
  test.each(TIMES)('at %s: 20 stars, the sun, the Moon and the planets', (time) => {
    const when = new Date(time)
    const turn = Rotation_EQJ_HOR(when, new Observer(spot.lat, spot.lon, 0))
    for (const [ra, dec] of STARS) {
      const [x, y, z] = onEquator(ra, dec)
      const real = plain(RotateVector(turn, new Vector(x, y, z, MakeTime(when))))
      expect(between(turned(fromStars(time, spot), x, y, z), real)).toBeLessThan(0.05)
    }
    for (const name of ['Sun', 'Moon', ...PLANETS] as const)
      expect(between(ours(name, time, spot).toward, theirs(name, time, spot)), name).toBeLessThan(
        0.3,
      )
    const moon = moonAt(time, spot)
    expect(Math.abs(moon.lit - Illumination(Body.Moon, when).phase_fraction * 100)).toBeLessThan(2)
    expect(Math.abs(((moon.age - MoonPhase(when) + 540) % 360) - 180)).toBeLessThan(0.5)
  })
})

test.each(FROM_JPL)('as NASA says ($spot.lat, $spot.lon)', ({ spot, time, seen }) => {
  for (const [name, [az, alt, lit]] of Object.entries(seen)) {
    const mine = ours(name as 'Sun', time, spot)
    expect(between(mine.toward, direction(az, alt)), name).toBeLessThan(0.2)
    if (name === 'Moon') expect(Math.abs(moonAt(time, spot).lit - lit)).toBeLessThan(2)
  }
})

describe('the horizon', () => {
  const pole = onEquator(0, 90)
  const now = TIMES[0]!

  test('the pole star stands as high as the latitude, in the north', () => {
    const at = azAlt(turned(fromStars(now, { lat: 40, lon: 0 }), ...pole))
    expect(at.alt).toBeCloseTo(40, 0)
    expect(Math.min(at.az, 360 - at.az)).toBeLessThan(1)
  })

  test('at the pole it is overhead, on the equator on the horizon, in the south below it', () => {
    const alt = (lat: number) => azAlt(turned(fromStars(now, { lat, lon: 10 }), ...pole)).alt
    expect(alt(90)).toBeGreaterThan(89.7)
    expect(Math.abs(alt(0))).toBeLessThan(0.3)
    expect(alt(-34)).toBeLessThan(-33)
  })

  test('directions go there and back; east is 90', () => {
    const { az, alt } = azAlt(direction(123, -20))
    expect([az, alt]).toEqual([expect.closeTo(123), expect.closeTo(-20)])
    expect(direction(90, 0)[1]).toBeCloseTo(-1)
  })
})
