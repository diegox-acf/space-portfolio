import { describe, expect, test } from 'vitest'
import { createDiskFrame } from '../../src/universe/logic/fall-path.ts'
import {
  alongNoodle,
  calmAlpha,
  createNoodle,
  layNoodle,
  noodleAlpha,
  stepNoodle,
} from '../../src/universe/logic/noodle.ts'

// Feature 006, FR-012 and pick E2: one line, front end first, gone within 4 s.
const disk = (x: number, y: number, r: number) =>
  Object.assign(createDiskFrame(), {
    c: { x, y },
    a: { x: r, y: 0 },
    b: { x: 0, y: r * 0.2 },
    hole: r * 0.24,
  })
const LAPTOP = { E: disk(430, 380, 400), y: 118 }
const PHONE = { E: disk(195, 170, 180), y: 84 }
const line = (signs: number, x = 60, step = 16) =>
  Array.from({ length: signs }, (_, i) => x + i * step)

describe('the noodle', () => {
  for (const [size, { E, y }] of [
    ['laptop', LAPTOP],
    ['phone', PHONE],
  ] as const)
    test.each([1, 7, 60])(`${size}: %s signs, front first, in order, gone within 4 s`, (signs) => {
      const xs = line(signs)
      const noodle = createNoodle(xs)
      layNoodle(noodle, E, xs[0]!, xs.at(-1)!, y)
      const p = { x: 0, y: 0, k: 0, angle: 0 }
      // It hangs where it was put, upright.
      for (let i = 0; i < signs; i++) {
        alongNoodle(noodle, noodle.at[i]!, p)
        expect(Math.abs(p.x - xs[i]!)).toBeLessThanOrEqual(1)
        expect(p.y).toBeCloseTo(y, 3)
        expect(Math.abs(p.angle)).toBeLessThan(0.1)
      }
      let time = 0
      let done = false
      while (!done && time < 5) {
        done = stepNoodle(noodle, 1 / 60)
        time += 1 / 60
        for (let i = 1; i < signs; i++) expect(noodle.at[i - 1]!).toBeGreaterThan(noodle.at[i]!)
      }
      expect(time).toBeLessThanOrEqual(4.02)
      expect(time).toBeGreaterThan(1.5)
      // All of it went in; nothing was cut off by the clock.
      expect(noodle.at[signs - 1]!).toBeGreaterThanOrEqual(noodle.length)
    })

  test('half a second of rest first, and then ever faster', () => {
    const xs = line(5)
    const noodle = createNoodle(xs)
    layNoodle(noodle, LAPTOP.E, xs[0]!, xs[4]!, LAPTOP.y)
    const before = Array.from(noodle.at)
    for (let i = 0; i < 29; i++) stepNoodle(noodle, 1 / 60)
    expect(Array.from(noodle.at)).toEqual(before)
    for (let i = 0; i < 60; i++) stepNoodle(noodle, 1 / 60)
    const a = noodle.at[0]!
    stepNoodle(noodle, 1 / 60)
    const slow = noodle.at[0]! - a
    for (let i = 0; i < 30; i++) stepNoodle(noodle, 1 / 60)
    const b = noodle.at[0]!
    stepNoodle(noodle, 1 / 60)
    expect(noodle.at[0]! - b).toBeGreaterThan(slow)
  })

  test('slow frames end it in time too', () => {
    const xs = line(60)
    const noodle = createNoodle(xs)
    layNoodle(noodle, PHONE.E, xs[0]!, xs.at(-1)!, PHONE.y)
    let time = 0
    while (!stepNoodle(noodle, 0.05)) time += 0.05
    expect(time).toBeLessThanOrEqual(4)
  })

  test('its opacity: in at once, out in the hole; under reduced motion a rest and a fade', () => {
    expect(noodleAlpha(0, 0)).toBe(0)
    expect(noodleAlpha(0, 0.2)).toBe(1)
    expect(noodleAlpha(1, 2)).toBe(0)
    expect(calmAlpha(1)).toBe(1)
    expect(calmAlpha(1.1 + 0.125)).toBeCloseTo(0.5, 6)
    expect(calmAlpha(1.36)).toBe(0)
  })
})
