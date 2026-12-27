import { afterEach, describe, expect, test } from 'vitest'
import { palette } from '../../tokens/generated/tokens.ts'
import { ROCK_REACH, rockGeometry } from '../../src/universe/materials/asteroid.ts'
import { disposeMaterials } from '../../src/universe/materials/toon.ts'
import { createRock } from '../../src/universe/observatory/rock.ts'
import { drawTrail, type Flight } from '../../src/universe/overlay/trail.ts'

// data-model.md › Asteroid (feature 007): the hero's rock and trail, which the comet shares. These
// numbers were read from the hero before the shape moved to one module: the hero must not change.
const POINTS = [
  [-0.9698, 0.4691, 0.3221],
  [-0.9983, 0.4828, -0.3316],
  [-0.5984, -0.2895, -0.842],
  [0.9598, 0.4642, 0.3188],
]
const SUM = 324.315310716629
const STEPS = [
  'save',
  'beginPath',
  'rect 0.00 0.00 1280.00 800.00',
  'arc 300.00 200.00 45.00 0.00 6.28',
  'clip evenodd',
  'beginPath',
  'moveTo 271.50 238.00',
  'lineTo 20.00 -10.00',
  'lineTo 328.50 162.00',
  'closePath',
  `fillStyle = ${palette.orange}`,
  'fill',
  'lineWidth = 3.50',
  `strokeStyle = ${palette.ink}`,
  'lineJoin = round',
  'stroke',
  'beginPath',
  'moveTo 281.40 224.80',
  'lineTo 81.60 36.20',
  'lineTo 318.60 175.20',
  'closePath',
  `fillStyle = ${palette.sun}`,
  'fill',
  'beginPath',
  'moveTo 291.00 212.00',
  'lineTo 146.00 84.50',
  'lineTo 309.00 188.00',
  'closePath',
  `fillStyle = ${palette.cream}`,
  'fill',
  'restore',
]

afterEach(() => disposeMaterials())

describe('the hero’s asteroid stays as it was', () => {
  test('the rock’s points', () => {
    const position = createRock().geometry.getAttribute('position')
    const point = (i: number) =>
      [position.getX(i), position.getY(i), position.getZ(i)].map((n) => Number(n.toFixed(4)))
    let sum = 0
    for (let i = 0; i < position.count; i++)
      sum += Math.abs(position.getX(i)) + 2 * Math.abs(position.getY(i)) + 3 * position.getZ(i)
    expect(position.count).toBe(240)
    expect([0, 47, 101, 239].map(point)).toEqual(POINTS)
    expect(sum).toBeCloseTo(SUM, 3)
  })

  test('the trail’s drawing, step by step', () => {
    const steps: string[] = []
    const say =
      (name: string) =>
      (...args: unknown[]) =>
        void steps.push(
          `${name} ${args.map((a) => (typeof a === 'number' ? a.toFixed(2) : String(a))).join(' ')}`.trim(),
        )
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_, name) => say(String(name)),
      set: (_, name, value) => {
        steps.push(`${String(name)} = ${typeof value === 'number' ? value.toFixed(2) : value}`)
        return true
      },
    })
    const flight: Flight = {
      rock: true,
      trail: true,
      x: 300,
      y: 200,
      dx: 0.8,
      dy: 0.6,
      r: 50,
      run: 900,
    }
    drawTrail(ctx as unknown as CanvasRenderingContext2D, 1280, 800, flight, false)
    expect(steps).toEqual(STEPS)
  })
})

test('ROCK_REACH holds the rock’s farthest point, and hardly more', () => {
  const position = rockGeometry().getAttribute('position')
  let far = 0
  for (let i = 0; i < position.count; i++)
    far = Math.max(far, Math.hypot(position.getX(i), position.getY(i), position.getZ(i)))
  expect(far).toBeLessThanOrEqual(ROCK_REACH)
  expect(far).toBeGreaterThan(ROCK_REACH - 0.05)
})
