import { describe, expect, test } from 'vitest'
import {
  createRangeTracker,
  nearestInRange,
  rangeDistance,
} from '../../src/universe/logic/range.ts'

// The land prompt's destination (FR-027): within its arrival distance; the autopilot target wins.
const placed = [
  { id: '/a', x: 0, z: 0, size: 1 },
  { id: '/b', x: 3, z: 0, size: 1 },
]

describe('nearestInRange', () => {
  test('the nearest destination within its arrival distance', () => {
    expect(nearestInRange({ x: 2.4, z: 0 }, placed, null)).toBe('/b')
    expect(nearestInRange({ x: 0.2, z: 0 }, placed, null)).toBe('/a')
  })

  test('outside every range: none', () => {
    expect(nearestInRange({ x: 30, z: 0 }, placed, null)).toBeNull()
  })

  test('the last autopilot target wins while it is in range', () => {
    expect(nearestInRange({ x: 2.4, z: 0 }, placed, '/a')).toBe('/a')
    expect(nearestInRange({ x: 0, z: rangeDistance(1) + 1 }, placed, '/a')).toBeNull()
  })
})

describe('createRangeTracker', () => {
  test('reports entering and leaving once each', () => {
    const track = createRangeTracker()
    expect(track({ x: 30, z: 0 }, placed, null)).toBeNull()
    expect(track({ x: 0.5, z: 0 }, placed, null)).toEqual({ entered: '/a' })
    expect(track({ x: 0.4, z: 0 }, placed, null)).toBeNull()
    expect(track({ x: 30, z: 0 }, placed, null)).toEqual({ left: '/a' })
    expect(track({ x: 31, z: 0 }, placed, null)).toBeNull()
  })

  test('moving straight from one range into another reports the new one', () => {
    const track = createRangeTracker()
    track({ x: 0, z: 0 }, placed, null)
    expect(track({ x: 3.2, z: 0 }, placed, null)).toEqual({ entered: '/b' })
  })
})

describe('a tracker seeded from the store', () => {
  test('reports leaving a range it started in', () => {
    const track = createRangeTracker('/a')
    expect(track({ x: 500, z: 500 }, [{ id: '/a', x: 0, z: 0, size: 1 }], null)).toEqual({
      left: '/a',
    })
  })
})
