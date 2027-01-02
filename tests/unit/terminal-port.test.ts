// @vitest-environment jsdom
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { destinations } from '../../src/lib/destinations.ts'
import { createJourneyStore, type JourneyStore } from '../../src/state/journey-store.ts'
import { createPort } from '../../src/universe/terminal-port.ts'

// How the universe answers the terminal (data-model.md › Port; contracts/overlay.md O4, O13 to O17),
// with the real journey and stand-ins for the address and the page.
const A = '/projects/project-1'
const B = '/contact'

let journey: JourneyStore
let onScreen: boolean
let settled: boolean
const openPage = vi.fn()
const parkOnMap = vi.fn()
const focusFlight = vi.fn()
const enterSky = vi.fn()
const flyToSky = vi.fn()
const port = () =>
  createPort({
    journey: () => journey.getState(),
    settled: () => settled,
    heroOnScreen: () => onScreen,
    openPage,
    parkOnMap,
    focusFlight,
    enterSky,
    flyToSky,
  })
const now = () => journey.getState()

const fly = () => {
  now().launch()
  now().swapped()
  now().revealed()
}
const landedOn = (id: string) => {
  fly()
  now().land(id)
  now().touchDown()
}

beforeEach(() => {
  journey = createJourneyStore()
  onScreen = settled = true
  for (const mock of [openPage, parkOnMap, focusFlight, enterSky, flyToSky]) mock.mockReset()
})

test('every place the test names exists', () => {
  expect(destinations.map((d) => d.id)).toEqual(expect.arrayContaining([A, B, '/dev/null']))
})

describe('ready (O4)', () => {
  test('at rest: the hero, the flight, a card, a parked flight', () => {
    expect(port().ready()).toBe(true)
    fly()
    expect(port().ready()).toBe(true)
    now().land(A)
    expect(port().ready()).toBe(false)
    now().touchDown()
    expect(port().ready()).toBe(true)
    now().park()
    expect(port().ready()).toBe(true)
  })
  test('not while the journey moves or the address is on its way', () => {
    now().launch()
    expect(port().ready()).toBe(false)
    now().swapped()
    now().revealed()
    settled = false
    expect(port().ready()).toBe(false)
  })
})

describe('here', () => {
  test('in space: the hero on screen, the flight, and a card with its place', () => {
    expect(port().here()).toEqual({ space: true, at: '/' })
    fly()
    expect(port().here()).toEqual({ space: true, at: null })
    now().land(A)
    now().touchDown()
    expect(port().here()).toEqual({ space: true, at: A })
  })
  test('a page to read: the hero scrolled past, and a parked flight', () => {
    onScreen = false
    expect(port().here()).toBeNull()
    onScreen = true
    landedOn(A)
    now().park()
    expect(port().here()).toBeNull()
  })
})

describe('go', () => {
  test('from the hero: a crossfade, then the autopilot (O13)', () => {
    expect(port().go(A)).toBe(true)
    expect(now()).toMatchObject({
      phase: 'warping',
      warp: { direction: 'out', crossfade: true },
      continueTo: A,
    })
  })

  test('in flight: as a pick in the autopilot, with the sky focused (O14)', () => {
    fly()
    now().fly(B)
    expect(port().go(A)).toBe(true)
    expect(now()).toMatchObject({ phase: 'flying', autopilot: { open: false, target: A } })
    expect(focusFlight).toHaveBeenCalledOnce()
  })

  test('from a card elsewhere: take off, then there, as Next mission (O15)', () => {
    landedOn(B)
    expect(port().go(A)).toBe(true)
    expect(now()).toMatchObject({ phase: 'takingOff', at: B, wanted: A })
    now().airborne()
    expect(now()).toMatchObject({ phase: 'flying', autopilot: { target: A } })
  })

  test('the card that is open stays (O16)', () => {
    landedOn(A)
    const before = now()
    expect(port().go(A)).toBe(true)
    expect(now()).toBe(before)
  })

  test('a page that is no place: the page, by poster swap', () => {
    const before = now()
    expect(port().go('/colophon')).toBe(true)
    expect(openPage).toHaveBeenLastCalledWith('/colophon')
    expect(now()).toBe(before)
  })

  test('/dev/null is a place like the others (feature 006, FR-022)', () => {
    expect(port().go('/dev/null')).toBe(true)
    expect(now()).toMatchObject({ phase: 'warping', continueTo: '/dev/null' })
    now().swapped()
    now().revealed()
    expect(port().go(A)).toBe(true)
    expect(port().go('/dev/null')).toBe(true)
    expect(now().autopilot.target).toBe('/dev/null')
    expect(openPage).not.toHaveBeenCalled()
  })

  test('not ready during a trip or in the black hole', () => {
    fly()
    now().fly('/dev/null')
    now().depart()
    expect(port().ready()).toBe(false)
    now().swapped()
    now().revealed()
    expect(port().ready()).toBe(true)
    now().takeControl()
    now().fall()
    expect(port().ready()).toBe(true)
    now().caught()
    expect(port().ready()).toBe(false)
  })

  test('says no where a page shows, and moves nothing (O18)', () => {
    onScreen = false
    expect(port().go(A)).toBe(false)
    expect(now().phase).toBe('hero')
    onScreen = true
    fly()
    now().park()
    expect(port().go(A)).toBe(false)
    expect(port().go('/dev/null')).toBe(false)
    expect(now().phase).toBe('parked')
    expect(openPage).not.toHaveBeenCalled()
  })

  test('a motion that began under the terminal ends, and the ship goes there', () => {
    fly()
    now().arrive(B)
    expect(port().go(A)).toBe(true)
    expect(now()).toMatchObject({ phase: 'takingOff', wanted: A })
    expect(port().go(B)).toBe(true)
    expect(now()).toMatchObject({ phase: 'takingOff', wanted: B })
  })
})

test('showMap: from the flight or a card only', () => {
  expect(port().showMap()).toBe(false)
  fly()
  expect(port().showMap()).toBe(true)
  now().land(A)
  now().touchDown()
  expect(port().showMap()).toBe(true)
  now().park()
  expect(port().showMap()).toBe(false)
  expect(parkOnMap).toHaveBeenCalledTimes(2)
})

// contracts/terminal.md (feature 011).
describe('to Planet 404, found or not', () => {
  const P = '.planet-404'
  test('from the hero and the sky by a launch, which it never offers again', () => {
    for (const from of [() => {}, () => (now().turnIn(), now().turned())]) {
      journey = createJourneyStore()
      from()
      expect(port().go(P)).toBe(true)
      expect(now()).toMatchObject({ phase: 'warping', continueTo: P, last: null })
      now().swapped()
      now().revealed()
      expect(now()).toMatchObject({ phase: 'flying', area: 'system', autopilot: { target: P } })
    }
  })
  test('a launch there keeps the last mission', () => {
    landedOn(A)
    now().takeOff()
    now().airborne()
    now().returnToHero()
    now().swapped()
    now().revealed()
    expect(now()).toMatchObject({ phase: 'hero', last: A })
    port().go(P)
    expect(now().last).toBe(A)
  })
  test('in flight, from a card, and beside the black hole', () => {
    fly()
    expect(port().go(P)).toBe(true)
    expect(now().autopilot.target).toBe(P)
    journey = createJourneyStore()
    landedOn(A)
    port().go(P)
    expect(now()).toMatchObject({ phase: 'takingOff', wanted: P })
    journey = createJourneyStore()
    port().go('/dev/null')
    now().swapped()
    now().revealed()
    now().takeControl()
    expect(now().area).toBe('void')
    port().go(P)
    now().depart()
    expect(now()).toMatchObject({ phase: 'warping', warp: { direction: 'home' } })
    now().swapped()
    now().revealed()
    expect(now()).toMatchObject({ phase: 'flying', area: 'system', autopilot: { target: P } })
  })
  test('while lost beside it: no longer lost', () => {
    now().printLost(true)
    now().printed()
    expect(port().go(P)).toBe(true)
    expect(now()).toMatchObject({ outside: 'through', autopilot: { target: P } })
  })
  test('landed there it says so, and its open card stays', () => {
    landedOn(P)
    const before = now()
    expect(port().here()).toEqual({ space: true, at: P })
    expect(port().go(P)).toBe(true)
    expect(now()).toBe(before)
    expect(openPage).not.toHaveBeenCalled()
  })
})

describe("in tonight's sky (feature 009)", () => {
  test('it waits during the turn, and answers there', () => {
    now().turnIn()
    expect(port().ready()).toBe(false)
    expect(port().here()).toBeNull()
    now().turned()
    onScreen = false
    expect(port().ready()).toBe(true)
    expect(port().here()).toEqual({ space: true, at: '/sky' })
    expect(port().showMap()).toBe(false)
  })

  test('open for a place launches from there', () => {
    now().turnIn()
    now().turned()
    expect(port().go(A)).toBe(true)
    expect(now()).toMatchObject({ phase: 'warping', continueTo: A })
  })

  test('open sky: the way in on the hill, the trip home from the flight or a card (K16, K17)', () => {
    expect(port().go('/sky')).toBe(true)
    expect(enterSky).toHaveBeenCalledOnce()
    expect(flyToSky).not.toHaveBeenCalled()
    fly()
    expect(port().go('/sky')).toBe(true)
    now().land(A)
    now().touchDown()
    expect(port().go('/sky')).toBe(true)
    expect(flyToSky).toHaveBeenCalledTimes(2)
    expect(enterSky).toHaveBeenCalledOnce()
    expect(openPage).not.toHaveBeenCalled()
  })

  test('open sky: there already nothing moves, and over a page it says no (K18, K19)', () => {
    now().turnIn()
    now().turned()
    const before = now()
    expect(port().go('/sky')).toBe(true)
    expect(now()).toBe(before)
    now().leaveSky()
    onScreen = false
    expect(port().go('/sky')).toBe(false)
    for (const mock of [enterSky, flyToSky, openPage]) expect(mock).not.toHaveBeenCalled()
  })
})
