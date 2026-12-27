import { describe, expect, test } from 'vitest'
import { settle, type Settled } from '../../src/universe/logic/address.ts'

// contracts/routes.md rules 3–7 and 12: when the journey settles, the address follows.
const A = '/projects/project-1'
const B = '/projects/project-2'
const at = (more: Partial<Settled>): Settled => ({
  phase: 'flying',
  at: null,
  path: '/system',
  wanted: null,
  openedFromFlight: false,
  ...more,
})

describe('the address follows the journey', () => {
  test.each<[string, Settled, ReturnType<typeof settle>]>([
    ['3: a card opens over free flight', at({ phase: 'landed', at: A }), 'push'],
    ['3: the card’s own address is already there', at({ phase: 'landed', at: A, path: A }), 'none'],
    ['4: take-off, opened from free flight', at({ path: A, openedFromFlight: true }), 'back'],
    ['5: take-off, reached another way', at({ path: A }), 'replace'],
    ['6: called off before the card opened', at({}), 'none'],
    ['6: called off on the way to the next mission', at({ path: A }), 'replace'],
    ['7: the next mission’s card', at({ phase: 'landed', at: B, path: A }), 'push'],
    ['7: on the way there, the address waits', at({ path: A, wanted: B }), 'none'],
    ['12: steering away on the way there', at({ path: A, openedFromFlight: true }), 'back'],
    [
      'beside a destination counts as free flight',
      at({ phase: 'approaching', path: A }),
      'replace',
    ],
  ])('rule %s', (_name, state, change) => {
    expect(settle(state)).toBe(change)
  })

  test('nothing changes while something still moves', () => {
    for (const phase of [
      'landing',
      'takingOff',
      'warping',
      'returning',
      'parked',
      'hero',
      'trapped',
    ] as const)
      expect(settle(at({ phase, at: A, path: B })), phase).toBe('none')
  })

  test('only destinations are left behind: the hero and other pages have their own rules', () => {
    for (const path of ['/', '/colophon']) expect(settle(at({ path })), path).toBe('none')
    // A place since feature 006.
    expect(settle(at({ path: '/dev/null' }))).toBe('replace')
  })
})
