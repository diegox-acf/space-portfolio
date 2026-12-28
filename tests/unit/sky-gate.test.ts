import { describe, expect, test } from 'vitest'
import { createGate } from '../../src/universe/sky/gate.ts'

describe('when the sky is drawn again', () => {
  /** How many of a second's frames are drawn, on a screen of `hertz`. */
  const drawn = (hertz: number, picture: (frame: number) => string) => {
    const gate = createGate()
    let count = 0
    for (let i = 0; i < hertz; i++) if (gate.due(picture(i), (i * 1000) / hertz)) count++
    return count
  }

  test('at rest about 30 times a second, whatever the screen', () => {
    expect(drawn(60, () => 'rest')).toBe(30)
    expect(drawn(144, () => 'rest')).toBeGreaterThan(27)
    expect(drawn(144, () => 'rest')).toBeLessThan(33)
    // A slow phone draws all it can.
    expect(drawn(24, () => 'rest')).toBe(24)
  })

  test('every frame while something moves', () => {
    expect(drawn(144, String)).toBe(144)
  })

  test('at once after the canvas was emptied', () => {
    const gate = createGate()
    expect(gate.due('rest', 0)).toBe(true)
    expect(gate.due('rest', 5)).toBe(false)
    gate.reset()
    expect(gate.due('rest', 6)).toBe(true)
  })
})
