import { describe, expect, test } from 'vitest'
import { pullDistance, pullScale } from '../../src/universe/logic/pull.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// data-model.md › Name loop `timeScale`; FR-012.
const { maxScale, zone } = motion.pull

describe('the pull speed-up', () => {
  test('1 outside the pull zone', () => {
    expect(pullScale(zone.laptop, 'laptop')).toBe(1)
    expect(pullScale(0.9, 'laptop')).toBe(1)
    expect(pullScale(zone.phone + 0.01, 'phone')).toBe(1)
  })

  test('rises to the pull token at the black hole', () => {
    expect(pullScale(0, 'laptop')).toBe(maxScale)
    expect(pullScale(0, 'phone')).toBe(maxScale)
  })

  test('rises steadily inside the zone, which is larger on a phone', () => {
    const half = pullScale(zone.laptop / 2, 'laptop')
    expect(half).toBeGreaterThan(1)
    expect(half).toBeLessThan(maxScale)
    expect(pullScale(0.4, 'laptop')).toBe(1)
    expect(pullScale(0.4, 'phone')).toBeGreaterThan(1)
  })

  test('distance is measured as a share of the stage width', () => {
    expect(pullDistance(500, 300, 500, 300, 1000)).toBe(0)
    expect(pullDistance(800, 700, 500, 300, 1000)).toBeCloseTo(0.5)
  })
})
