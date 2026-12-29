import { describe, expect, test, vi } from 'vitest'
import { moonAt, planetAt, sunAt } from '../../src/sky/bodies.ts'
import { direction } from '../../src/sky/horizon.ts'
import { createLens } from '../../src/universe/sky/lens.ts'
import { angleToward, drawMoon } from '../../src/universe/sky/moon.ts'
import { drawLines, drawWord, starRadius, type Box } from '../../src/universe/sky/paint.ts'
import { frontOf } from '../../src/universe/sky/view.ts'

// FR-007, contracts/screen.md › What is drawn: the Moon's lit side points at the sun, from both halves
// of the world; nothing below the horizon.
const MADRID = { lat: 40.4, lon: -3.7 }
const SYDNEY = { lat: -33.9, lon: 151.2 }

/** How the Moon stands on the screen of somebody who faces it. */
function seenFrom(spot: { lat: number; lon: number }, time: number) {
  const lens = createLens()
  lens.size({ width: 1280, height: 800, layout: 'laptop' })
  const moon = moonAt(time, spot)
  lens.aim(moon.az, 0)
  const at = { x: 0, y: 0 }
  expect(lens.project(...moon.toward, at)).toBe(true)
  return {
    moon,
    sunward: angleToward(lens, moon.toward, at, sunAt(time, spot).toward),
    poleward: angleToward(lens, moon.toward, at, direction(0, spot.lat)),
  }
}

describe('the Moon', () => {
  // First quarter on 2026-12-17; both evenings are an hour or two after sunset.
  test('at first quarter its right side is lit in Madrid and its left side in Sydney', () => {
    const north = seenFrom(MADRID, Date.parse('2026-12-17T19:00:00Z'))
    expect(north.moon.alt).toBeGreaterThan(20)
    expect(north.moon.lit).toBeGreaterThan(40)
    expect(north.moon.lit).toBeLessThan(65)
    expect(Math.cos(north.sunward)).toBeGreaterThan(0.6)
    const south = seenFrom(SYDNEY, Date.parse('2026-12-17T10:30:00Z'))
    expect(south.moon.alt).toBeGreaterThan(20)
    expect(Math.cos(south.sunward)).toBeLessThan(-0.6)
  })

  test('its north is up in Madrid and down in Sydney', () => {
    expect(Math.sin(seenFrom(MADRID, Date.parse('2026-12-17T19:00:00Z')).poleward)).toBeLessThan(
      -0.6,
    )
    expect(Math.sin(seenFrom(SYDNEY, Date.parse('2026-12-17T10:30:00Z')).poleward)).toBeGreaterThan(
      0.6,
    )
  })

  test('the visitor faces the side where it crosses the sky', () => {
    expect([frontOf(40), frontOf(0), frontOf(-34)]).toEqual([180, 180, 0])
  })

  test.each([
    [0, 0],
    [25, 0.25],
    [50, 0.5],
    [75, 0.75],
    [100, 1],
  ])('%i %% lit: that share of the disc is bright', (lit, share) => {
    // The lit part's area: half the disc, less or more half an ellipse.
    const calls: unknown[][] = []
    const g = new Proxy({} as Record<string, unknown>, {
      get:
        (_t, name) =>
        (...args: unknown[]) =>
          void calls.push([name, ...args]),
      set: () => true,
    }) as unknown as CanvasRenderingContext2D
    drawMoon(g, { x: 0, y: 0 }, { radius: 10, lit, sunward: 0, poleward: 0 })
    const ellipse = calls.find(([name]) => name === 'ellipse')!
    const less = ellipse[8] as boolean
    const area = 0.5 + ((less ? -1 : 1) * (ellipse[3] as number)) / 10 / 2
    expect(area).toBeCloseTo(share, 6)
  })
})

describe('what is drawn', () => {
  const lens = createLens()
  lens.size({ width: 1280, height: 800, layout: 'laptop' })
  lens.aim(180, 0)
  const lines = (from: number, to: number) => {
    const g = { beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn() }
    const dirs = Float64Array.from([...direction(180, from), ...direction(185, to)])
    const figure = { dirs, pairs: [0, 1], gaps: Float32Array.from([4, 4]) }
    drawLines(g as unknown as CanvasRenderingContext2D, [figure], lens, 1280)
    return g
  }

  test('a line stops short of its stars, and at the horizon', () => {
    const at = { x: 0, y: 0 }
    const up = lines(30, 20)
    lens.project(...direction(180, 30), at)
    const [x, y] = up.moveTo.mock.calls[0]!
    expect(Math.hypot(x - at.x, y - at.y)).toBeCloseTo(4, 6)
    // Whichever end is the lower one.
    for (const g of [lines(20, -20), lines(-20, 20)]) {
      expect(g.lineTo).toHaveBeenCalledTimes(1)
      expect(g.lineTo.mock.calls[0]![1]).toBeLessThanOrEqual(lens.horizon() + 0.01)
    }
    expect(lines(-5, -9).lineTo).not.toHaveBeenCalled()
  })

  test('brighter is larger', () => {
    expect(starRadius(6)).toBeCloseTo(0.62)
    expect(starRadius(-1.4)).toBeGreaterThan(4.5)
  })

  test('two words never lie on each other, and none leaves its room', () => {
    const g = {
      measureText: () => ({ width: 40 }),
      strokeText: vi.fn(),
      fillText: vi.fn(),
    } as unknown as CanvasRenderingContext2D
    const taken: Box[] = []
    const room: Box = [0, 60, 1280, 600]
    const print = (x: number, y: number) =>
      drawWord(g, 'Mars', x, y, { colour: 'red' }, room, taken)
    expect(print(300, 300)).toBe(true)
    expect(print(320, 304)).toBe(false)
    expect(print(320, 340)).toBe(true)
    expect(print(10, 300)).toBe(false)
    expect(print(300, 64)).toBe(false)
    expect(taken).toHaveLength(2)
  })
})

test('Jupiter from Madrid is where the lens says it is', () => {
  const time = Date.parse('2026-12-24T01:00:00Z')
  const lens = createLens()
  lens.size({ width: 1280, height: 800, layout: 'laptop' })
  const jupiter = planetAt('Jupiter', time, MADRID)
  lens.aim(jupiter.az, 0)
  const at = { x: 0, y: 0 }
  lens.project(...jupiter.toward, at)
  expect(at.x).toBeCloseTo(640, 0)
})
