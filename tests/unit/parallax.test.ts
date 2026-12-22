import { describe, expect, test } from 'vitest'
import {
  driftAt,
  layerOffset,
  pointerInput,
  tiltInput,
  usedInput,
} from '../../src/universe/logic/parallax.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// data-model.md › Parallax; motion.md › Parallax X1.
const { factor, maxX, maxY, drift } = motion.parallax

describe('pointer input', () => {
  test('maps the window to −1…1 on both axes', () => {
    expect(pointerInput(0, 0, 1000, 800)).toEqual({ x: -1, y: -1 })
    expect(pointerInput(500, 400, 1000, 800)).toEqual({ x: 0, y: 0 })
    expect(pointerInput(1000, 800, 1000, 800)).toEqual({ x: 1, y: 1 })
  })

  test('stays inside −1…1 at the edges', () => {
    expect(pointerInput(-50, 900, 1000, 800)).toEqual({ x: -1, y: 1 })
  })
})

describe('tilt input', () => {
  test('gamma ÷ 25 and (beta − 40) ÷ 25', () => {
    expect(tiltInput(12.5, 52.5)).toEqual({ x: 0.5, y: 0.5 })
    expect(tiltInput(0, 40)).toEqual({ x: 0, y: 0 })
  })

  test('clamped to −1…1', () => {
    expect(tiltInput(90, -30)).toEqual({ x: 1, y: -1 })
  })
})

describe('layer offset', () => {
  test('offset = −input × factor × max, per layer', () => {
    expect(layerOffset({ x: 1, y: 1 }, factor.hill)).toEqual({ x: -maxX, y: -maxY })
    const name = layerOffset({ x: -1, y: -1 }, factor.name)
    expect(name.x).toBeCloseTo(16.8)
    expect(name.y).toBeCloseTo(9.6)
    expect(layerOffset({ x: 1, y: -1 }, factor.sky)).toEqual({ x: -0, y: 0 })
  })
})

describe('which input is used', () => {
  test('0 when the pointer has left', () => {
    expect(usedInput({ reduced: false, pointer: null, tilt: null, drift: null })).toEqual({
      x: 0,
      y: 0,
    })
  })

  test('all 0 under reduced motion, whatever the input', () => {
    const input = { x: 0.7, y: -0.4 }
    expect(usedInput({ reduced: true, pointer: input, tilt: input, drift: input })).toEqual({
      x: 0,
      y: 0,
    })
  })

  test('tilt wins over the drift; the pointer is used where there is no tilt', () => {
    const tilt = { x: 0.5, y: 0.1 }
    const drift = { x: 0.2, y: 0.2 }
    expect(usedInput({ reduced: false, pointer: null, tilt, drift })).toBe(tilt)
    expect(usedInput({ reduced: false, pointer: null, tilt: null, drift })).toBe(drift)
    const pointer = { x: -0.3, y: 0.3 }
    expect(usedInput({ reduced: false, pointer, tilt: null, drift: null })).toBe(pointer)
  })
})

describe('idle drift', () => {
  test('a slow loop that stays inside the drift amount', () => {
    let moved = false
    for (let s = 0; s < 30; s += 0.25) {
      const { x, y } = driftAt(s)
      expect(Math.abs(x)).toBeLessThanOrEqual(drift.amount + 1e-9)
      expect(Math.abs(y)).toBeLessThanOrEqual(drift.amount + 1e-9)
      if (Math.abs(x) > 0.1) moved = true
    }
    expect(moved).toBe(true)
  })

  test('comes back after its period', () => {
    const period = drift.periodX / 1000
    expect(driftAt(period).x).toBeCloseTo(driftAt(0).x)
  })
})
