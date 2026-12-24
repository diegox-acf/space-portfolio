import { describe, expect, test } from 'vitest'
import { pickSpot, type ScreenSpot } from '../../src/universe/logic/pointing.ts'

// Which destination a press is on (FR-013; data-model.md › Pointing).
const spot = (id: string, x: number, radius: number, inner = 0): ScreenSpot => ({
  id,
  x,
  y: 0,
  radius,
  inner,
})

describe('pickSpot', () => {
  test('nothing under the pointer: null', () => {
    expect(pickSpot([spot('/a', 0, 20)], 100, 0)).toBeNull()
  })

  test('small bodies keep a reach of at least 14 px, or 22 px for a finger', () => {
    expect(pickSpot([spot('/tiny', 0, 1)], 13, 0)).toBe('/tiny')
    expect(pickSpot([spot('/tiny', 0, 1)], 15, 0)).toBeNull()
    expect(pickSpot([spot('/tiny', 0, 1)], 21, 0, 22)).toBe('/tiny')
  })

  test('a small thing in front of a planet wins near its own middle', () => {
    const spots = [spot('/planet', 0, 100), spot('/small', 60, 8)]
    expect(pickSpot(spots, 62, 0)).toBe('/small')
    expect(pickSpot(spots, 20, 0)).toBe('/planet')
  })

  test('the middle of a ring belongs to the body inside it', () => {
    const spots = [spot('/ring', 0, 90, 45), spot('/earth', 0, 45)]
    expect(pickSpot(spots, 10, 0)).toBe('/earth')
    expect(pickSpot(spots, 48, 0)).toBe('/earth')
    expect(pickSpot(spots, 80, 0)).toBe('/ring')
  })
})
