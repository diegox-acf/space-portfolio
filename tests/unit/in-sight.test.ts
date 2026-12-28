import { describe, expect, test } from 'vitest'
import type { Phase } from '../../src/state/journey-store.ts'
import { coversPage, shipInSight } from '../../src/universe/logic/in-sight.ts'

// Feature 008, data-model.md › `ship` by phase.
describe('shipInSight', () => {
  test.each<[Phase, boolean]>([
    ['hero', false],
    ['parked', false],
    ['landed', false],
    ['turning', false],
    ['sky', false],
    // All four warps: out, to the black hole and home are `warping`, the way back `returning`.
    ['warping', true],
    ['returning', true],
    ['printing', true],
    ['flying', true],
    ['approaching', true],
    ['trapped', true],
  ])('%s: %s, whatever it was before', (phase, seen) => {
    expect(shipInSight(phase, false)).toBe(seen)
    expect(shipInSight(phase, true)).toBe(seen)
  })

  test.each<Phase>(['landing', 'takingOff'])(
    '%s: the scene says when it goes or comes',
    (phase) => {
      expect(shipInSight(phase, true)).toBe(true)
      expect(shipInSight(phase, false)).toBe(false)
    },
  )
})

test('a warp, and the closing circle, cover the page; a print-in shows it', () => {
  const covering = (
    [
      'hero',
      'warping',
      'printing',
      'flying',
      'landed',
      'returning',
      'parked',
      'trapped',
      'turning',
      'sky',
    ] as const
  ).filter(coversPage)
  expect(covering).toEqual(['warping', 'returning', 'trapped'])
})
