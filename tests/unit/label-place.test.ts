import { describe, expect, test } from 'vitest'
import { labelPlace, onLabel, onLeader, placeLabel } from '../../src/universe/logic/label-place.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// data-model.md › Pointing: `Pointing.label` (FR-012).
const P = motion.pointing
const label = { width: 200, height: 48 }
const at = (x: number, y: number, screen = { width: 1000, height: 700 }, size = 60) =>
  placeLabel({ x, y, size }, label, screen, labelPlace())

describe('placeLabel', () => {
  test('above, centred, with a gap for the line', () => {
    const place = at(500, 400)
    expect(place).toMatchObject({ side: 'above', x: 400, y: 400 - 30 - P.gap - 48 })
    // The line runs from the ring up to the label.
    expect(place.fromX).toBe(500)
    expect(place.toX).toBe(500)
    expect(place.toY).toBe(place.y + 48)
    expect(place.fromY).toBeLessThan(400)
    expect(place.fromY).toBeGreaterThan(place.toY)
  })
  test('below when there is no room above', () => {
    const place = at(500, 60)
    expect(place).toMatchObject({ side: 'below', y: 60 + 30 + P.gap })
    expect(place.toY).toBe(place.y)
  })
  test.each([
    [0, 0],
    [320, 0],
    [0, 480],
    [320, 480],
    [160, 240],
  ])('always inside a 320 px screen: pointed at %i, %i', (x, y) => {
    const place = at(x, y, { width: 320, height: 480 })
    expect(place.x).toBeGreaterThanOrEqual(P.inset)
    expect(place.y).toBeGreaterThanOrEqual(P.inset)
    expect(place.x + label.width).toBeLessThanOrEqual(320 - P.inset)
    expect(place.y + label.height).toBeLessThanOrEqual(480 - P.inset)
    // The line ends on the label's edge.
    expect(place.toX).toBeGreaterThan(place.x)
    expect(place.toX).toBeLessThan(place.x + label.width)
  })
  test('a disc that fills the screen still leaves the label inside', () => {
    const place = at(160, 240, { width: 320, height: 480 }, 900)
    expect(place.y).toBeGreaterThanOrEqual(P.inset)
    expect(place.y + label.height).toBeLessThanOrEqual(480 - P.inset)
  })
})

describe('the pointer on the label', () => {
  const shown = { id: '/a', at: at(500, 400), ...label }
  test('on the label, and along its line, not beside them', () => {
    expect(onLabel(shown, 500, shown.at.y + 5)).toBe(true)
    expect(onLabel(shown, 500, shown.at.y - 5)).toBe(false)
    const between = (shown.at.fromY + shown.at.toY) / 2
    expect(onLeader(shown, 505, between)).toBe(true)
    expect(onLeader(shown, 500 + P.minReach + 5, between)).toBe(false)
  })
})
