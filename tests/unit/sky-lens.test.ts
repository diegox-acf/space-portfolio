import { describe, expect, test } from 'vitest'
import { between, direction, fromStars, onEquator, turned } from '../../src/sky/horizon.ts'
import { STAR_COUNT, STARS } from '../../src/sky/data/stars.ts'
import { unpackStars } from '../../src/sky/star-list.ts'
import { LAYOUT } from '../../src/universe/observatory/layout.ts'
import { createLens, STRIP } from '../../src/universe/sky/lens.ts'

// research R6; data-model.md › View › Lens (FR-009, FR-010, SC-002).
const STAGES = [
  { name: 'laptop', width: 1280, height: 800, layout: 'laptop', across: 120 },
  { name: 'phone', width: 390, height: 844, layout: 'phone', across: 50 },
  { name: 'wide screen', width: 2560, height: 1080, layout: 'laptop', across: 120 },
] as const

describe.each(STAGES)('on a $name', ({ width, height, layout, across }) => {
  const lens = createLens()
  lens.size({ width, height, layout })
  const point = { x: 0, y: 0 }

  test('there and back', () => {
    for (const [az, raised] of [
      [180, 0],
      [-30, 20],
      [725, lens.room()],
    ] as const) {
      lens.aim(az, raised)
      for (let i = 0; i <= 10; i++) {
        const [x, y] = [(width * i) / 10, (height * ((i * 7) % 11)) / 11]
        const toward = lens.toward(x, y)
        expect(Math.hypot(...toward)).toBeCloseTo(1, 9)
        expect(lens.project(...toward, point)).toBe(true)
        expect(point.x).toBeCloseTo(x, 4)
        expect(point.y).toBeCloseTo(y, 4)
      }
    }
  })

  test('the middle of the opening view looks where it says, with the horizon on the ridge', () => {
    lens.aim(180, 0)
    expect(lens.project(...direction(180, lens.opening()), point)).toBe(true)
    expect(point.x).toBeCloseTo(width / 2, 6)
    expect(point.y).toBeCloseTo((height - STRIP[layout]) / 2, 6)
    lens.project(...direction(180, 0), point)
    expect(point.y).toBeCloseTo(lens.horizon(), 6)
    expect(point.y).toBeGreaterThan(LAYOUT[layout].ridge * height)
    expect(point.y).toBeLessThanOrEqual(height - STRIP[layout] - 12 + 0.01)
  })

  test(`${across}° across, and east is to the right of south's left`, () => {
    lens.aim(180, 0)
    const lensHeight = lens.opening() / 2
    // Level with the lens's own middle the picture is exactly this wide.
    const y = (() => {
      lens.project(...direction(180, lensHeight), point)
      return point.y
    })()
    expect(between(lens.toward(0, y), lens.toward(width, y))).toBeCloseTo(across, 5)
    lens.project(...direction(170, 20), point)
    expect(point.x).toBeLessThan(width / 2)
  })

  test('shapes stay true: a small circle in the sky is a circle on the screen', () => {
    lens.aim(40, 10)
    for (const [x, y] of [
      [width / 2, height / 3],
      [width * 0.1, height * 0.2],
    ] as const) {
      const spot = lens.toward(x, y)
      const right = { x: 0, y: 0 }
      const over = { x: 0, y: 0 }
      // Two small steps at a right angle, both of the same length.
      const east: [number, number, number] = [-spot[1], spot[0], 0]
      const length = Math.hypot(...east)
      const e = east.map((c) => c / length) as typeof east
      const n: typeof east = [
        spot[1] * e[2] - spot[2] * e[1],
        spot[2] * e[0] - spot[0] * e[2],
        spot[0] * e[1] - spot[1] * e[0],
      ]
      const step = 1e-4
      lens.project(spot[0] + e[0] * step, spot[1] + e[1] * step, spot[2] + e[2] * step, right)
      lens.project(spot[0] + n[0] * step, spot[1] + n[1] * step, spot[2] + n[2] * step, over)
      const a = [right.x - x, right.y - y] as const
      const b = [over.x - x, over.y - y] as const
      expect(Math.hypot(...a) / Math.hypot(...b)).toBeCloseTo(1, 2)
      expect((a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b)).toBeCloseTo(0, 2)
    }
  })

  test('looking up: no higher than the top, and the horizon sinks', () => {
    lens.aim(0, 0)
    const before = lens.horizon()
    lens.aim(0, lens.room() + 50)
    const top = lens.horizon()
    expect(top).toBeGreaterThan(before)
    lens.aim(0, lens.room())
    expect(lens.horizon()).toBeCloseTo(top)
    // The very top of the sky is well inside the picture.
    expect(lens.project(0, 0, 1, point)).toBe(true)
    expect(point.y).toBeGreaterThan(62)
  })

  test('nothing behind the visitor is drawn', () => {
    lens.aim(180, 0)
    expect(lens.project(...direction(0, -20), point)).toBe(false)
  })

  test('a drag of a few px turns by as much as the sky under the hand moves', () => {
    lens.aim(180, 0)
    const held = lens.toward(width / 2, (height - STRIP[layout]) / 2)
    const per = lens.perDegree()
    lens.aim(180 - 10 / per.x, 10 / per.y)
    lens.project(...held, point)
    expect(point.x - width / 2).toBeCloseTo(10, 0)
    expect(point.y - (height - STRIP[layout]) / 2).toBeCloseTo(10, 0)
  })
})

test('ten bright stars are as far apart on the picture as in the sky, within 1° (SC-002)', () => {
  const lens = createLens()
  lens.size(STAGES[0])
  lens.aim(180, 0)
  const { directions } = unpackStars(STARS, STAR_COUNT)
  const turn = fromStars(Date.parse('2027-01-20T21:00:00Z'), { lat: 40.4, lon: -3.7 })
  const shown: { real: readonly number[]; x: number; y: number }[] = []
  for (let i = 0; i < STAR_COUNT && shown.length < 10; i++) {
    const real = directions.slice(i * 3, i * 3 + 3) as unknown as [number, number, number]
    const here = turned(turn, ...real)
    const point = { x: 0, y: 0 }
    if (here[2] > 0 && lens.project(...here, point) && point.x > 0 && point.x < 1280 && point.y > 0)
      shown.push({ real: [...real], x: Math.round(point.x), y: Math.round(point.y) })
  }
  expect(shown).toHaveLength(10)
  for (const a of shown)
    for (const b of shown) {
      const drawn = between(lens.toward(a.x, a.y), lens.toward(b.x, b.y))
      const real = between(a.real as [number, number, number], b.real as [number, number, number])
      expect(Math.abs(drawn - real)).toBeLessThan(1)
    }
  expect(onEquator(0, 90)[2]).toBe(1)
})
