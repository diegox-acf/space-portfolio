import { describe, expect, test } from 'vitest'
import { PLANET_404 } from '../../src/lib/planet-404.ts'
import {
  settle,
  skyHome,
  skyLed,
  type Settled,
  type SkyNow,
} from '../../src/universe/logic/address.ts'

// contracts/routes.md rules 3–7 and 12: when the journey settles, the address follows.
const A = '/projects/project-1'
const B = '/projects/project-2'
const at = (more: Partial<Settled>): Settled => ({
  phase: 'flying',
  at: null,
  path: '/system',
  wanted: null,
  openedFromFlight: false,
  outside: null,
  wrong: false,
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

  // Feature 011, planet.md P1 and P2.
  test.each<[string, Settled, ReturnType<typeof settle>]>([
    ['landed on it, /system stays', at({ phase: 'landed', at: PLANET_404 }), 'none'],
    ['on the way from a card, its address goes', at({ path: A, wanted: PLANET_404 }), 'replace'],
    [
      'the same, opened from the flight',
      at({ path: A, wanted: PLANET_404, openedFromFlight: true }),
      'back',
    ],
    [
      'landed on it, still at a card’s address',
      at({ phase: 'landed', at: PLANET_404, path: A }),
      'replace',
    ],
    ['while the camera goes down', at({ phase: 'landing', at: PLANET_404, path: A }), 'none'],
  ])('Planet 404: %s', (_name, state, change) => {
    expect(settle(state)).toBe(change)
  })

  // Feature 011, not-found.md N6 to N11: the flight began at a wrong address.
  test.each<[string, Partial<Settled>, ReturnType<typeof settle>]>([
    ['lost beside the planet, it stays', { outside: 'lost' }, 'none'],
    ['N6: Autopilot home replaces it as it starts', { outside: 'lost', wanted: 'home' }, 'replace'],
    ['N8: steered back inside', {}, 'replace'],
    ['N11: on the way to a place, it waits', { outside: 'lost', wanted: A }, 'none'],
    ['N11: the same, inside the edge', { wanted: A }, 'none'],
    ['N11: landed there, its own entry', { phase: 'landed', at: A }, 'push'],
    [
      'the planet asked for by name: free flight',
      { outside: 'through', wanted: PLANET_404 },
      'replace',
    ],
  ])('a wrong address: %s', (_name, state, change) => {
    for (const path of ['/nope', '/projects/nope'])
      expect(settle(at({ path, wrong: true, ...state })), path).toBe(change)
  })

  test('lost again at /system, steering on the way home: nothing to change (N7)', () => {
    expect(settle(at({ outside: 'lost' }))).toBe('none')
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

describe('the sky’s address (contracts/routes.md K1 to K5, K15)', () => {
  const sky = (more: Partial<SkyNow>): SkyNow => ({
    phase: 'sky',
    turn: null,
    path: '/sky',
    onHero: true,
    waiting: false,
    ...more,
  })

  test.each<[string, SkyNow, ReturnType<typeof skyHome>]>([
    [
      'K2: on the way in, before its address',
      sky({ phase: 'turning', turn: 'in', path: '/' }),
      'turn',
    ],
    ['K3: opened from the hero', sky({}), 'back'],
    ['K3: opened by a link', sky({ onHero: false }), 'push'],
    ['K15: its address is still on its way', sky({ path: '/', waiting: true }), 'wait'],
    ['K15: Forward on the way back, then out again', sky({ phase: 'turning', turn: 'in' }), 'back'],
    ['K15: already on the way back', sky({ phase: 'turning', turn: 'out' }), 'none'],
    ['the hero', sky({ phase: 'hero', path: '/' }), 'none'],
  ])('%s', (_name, now, step) => {
    expect(skyHome(now)).toBe(step)
  })

  test.each<[string, SkyNow['phase'], SkyNow['turn'], string, boolean, ReturnType<typeof skyLed>]>([
    ['K4: Back to the hero', 'sky', null, '/', true, 'out'],
    ['K4: in the middle of the way in', 'turning', 'in', '/', true, 'out'],
    ['already on the way back', 'turning', 'out', '/', true, 'none'],
    ['Forward on the way back', 'turning', 'out', '/sky', true, 'in'],
    ['a link to it on the way back', 'turning', 'out', '/sky', false, 'none'],
    ['its own address arrives', 'sky', null, '/sky', false, 'none'],
    ['K13: another page', 'sky', null, '/about', false, 'leave'],
    ['K15: another page during the turn', 'turning', 'in', '/about', false, 'leave'],
    ['K5: Forward from the resting hero', 'hero', null, '/sky', true, 'none'],
  ])('%s', (_name, phase, turn, to, popped, step) => {
    expect(skyLed({ phase, turn }, to, popped)).toBe(step)
  })
})
