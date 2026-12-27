import { describe, expect, test } from 'vitest'
import {
  aimFall,
  alongFall,
  createDiskFrame,
  createFall,
  fallAlpha,
  fallSize,
  fallStep,
  fallStretch,
  onDisk,
  planFall,
  upright,
} from '../../src/universe/logic/fall-path.ts'

// The path of the hero's letters (D-055), shared with the void's words (feature 006, R6).
const E = Object.assign(createDiskFrame(), {
  c: { x: 400, y: 300 },
  a: { x: 200, y: 10 },
  b: { x: -5, y: 40 },
  hole: 48,
})
const at = { x: 0, y: 0 }

describe('a fall', () => {
  test('starts at the sign, meets the disk’s nearest edge halfway, ends well inside', () => {
    const fall = createFall()
    planFall({ x: 120, y: 90 }, E, fall)
    expect(alongFall(fall, E, 0, at)).toEqual({ x: 120, y: 90 })
    const { x, y } = alongFall(fall, E, 0.5, at)
    expect(x).toBeCloseTo(fall.edge.x, 6)
    expect(y).toBeCloseTo(fall.edge.y, 6)
    expect(fall.edge.x).toBeLessThan(E.c.x)
    alongFall(fall, E, 1, at)
    const inside = onDisk(E, fall.angle + fall.turn * 1.7 * Math.PI, 0.15, { x: 0, y: 0 })
    expect(at.x).toBeCloseTo(inside.x, 6)
    expect(at.y).toBeCloseTo(inside.y, 6)
  })

  test('one unbroken way', () => {
    const fall = createFall()
    planFall({ x: 700, y: 120 }, E, fall)
    let last = { ...alongFall(fall, E, 0, at) }
    for (let u = 0.01; u <= 1; u += 0.01) {
      alongFall(fall, E, u, at)
      expect(Math.hypot(at.x - last.x, at.y - last.y)).toBeLessThan(30)
      last = { ...at }
    }
  })

  test('aimed again at a disk that moved, it keeps its way around', () => {
    const fall = createFall()
    planFall({ x: 120, y: 90 }, E, fall)
    const { angle, turn } = fall
    const moved = { ...E, c: { x: 430, y: 320 } }
    aimFall(150, 110, moved, fall)
    expect(fall).toMatchObject({ angle, turn, from: { x: 150, y: 110 }, disk: moved.c })
    expect(fall.edge.x).toBeCloseTo(onDisk(moved, angle, 0.95, at).x, 6)
  })

  test('the look: longer, smaller, redder, gone at the end', () => {
    expect([fallStretch(0), fallSize(0), fallAlpha(0), fallStep(0)]).toEqual([1, 1, 1, 0])
    expect(fallStretch(1)).toBeCloseTo(2.6, 9)
    expect(fallSize(1)).toBeCloseTo(0.2, 9)
    expect(fallAlpha(1)).toBe(0)
    expect([0.21, 0.4, 0.6, 0.8].map(fallStep)).toEqual([0, 1, 2, 3])
  })

  test('a sign never stands on its head', () => {
    for (let a = -3.1; a < 3.2; a += 0.1)
      expect(Math.abs(upright(Math.cos(a), Math.sin(a)))).toBeLessThanOrEqual(Math.PI / 2 + 1e-9)
  })
})
