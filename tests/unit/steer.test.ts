import { describe, expect, test } from 'vitest'
import { motion } from '../../tokens/generated/tokens.ts'
import { classifyPress, hitRadius, steerToward, steersYet } from '../../src/universe/logic/steer.ts'

// data-model.md › Press; Flight state.input; D-074, D-077.
const T = motion.touch

describe('steerToward', () => {
  test('a point straight ahead: full thrust, no turn', () => {
    const r = steerToward({ x: 0, z: 0, heading: 0 }, { x: 0, z: -20 })
    expect(r.turn).toBeCloseTo(0, 6)
    expect(r.thrust).toBe(1)
  })

  test('a point to the left turns left, one to the right turns right', () => {
    // heading 0 faces −z; +x is to the right
    const left = steerToward({ x: 0, z: 0, heading: 0 }, { x: -10, z: -10 })
    const right = steerToward({ x: 0, z: 0, heading: 0 }, { x: 10, z: -10 })
    expect(left.turn).toBeGreaterThan(0)
    expect(right.turn).toBeLessThan(0)
  })

  test('a point behind: turn hard with little thrust', () => {
    const r = steerToward({ x: 0, z: 0, heading: 0 }, { x: 1, z: 20 })
    expect(Math.abs(r.turn)).toBe(1)
    expect(r.thrust).toBe(motion.steer.wide)
  })

  test('a point closer than steer.near: brake gently', () => {
    const r = steerToward({ x: 0, z: 0, heading: 0 }, { x: 0, z: -1 })
    expect(r.thrust).toBe(motion.steer.back)
  })
})

describe('classifyPress', () => {
  test('short and still is a tap', () => {
    expect(classifyPress(T.tapMs - 1, T.moveP - 1)).toBe('tap')
  })

  test('long or moving is a hold', () => {
    expect(classifyPress(T.tapMs, 0)).toBe('hold')
    expect(classifyPress(50, T.moveP)).toBe('hold')
  })
})

describe('steersYet', () => {
  test('a finger steers from touch-down', () => {
    expect(steersYet('touch', 0)).toBe(true)
  })

  test('a mouse steers only after touch.tapMs, so a click never jerks the ship', () => {
    expect(steersYet('mouse', T.tapMs - 1)).toBe(false)
    expect(steersYet('mouse', T.tapMs)).toBe(true)
  })
})

describe('hitRadius', () => {
  test('never under touch.hitPx', () => {
    expect(hitRadius(4)).toBe(T.hitPx)
    expect(hitRadius(60)).toBe(60)
  })
})
