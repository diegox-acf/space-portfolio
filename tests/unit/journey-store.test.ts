// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { resetJourneyStorageMemory } from '../../src/state/journey-storage.ts'
import { createJourneyStore, type JourneyStore } from '../../src/state/journey-store.ts'

// data-model.md › Journey: phases, transitions and what is remembered.
let store: JourneyStore
const state = () => store.getState()

beforeEach(() => {
  localStorage.clear()
  resetJourneyStorageMemory()
  store = createJourneyStore()
})
afterEach(() => {
  localStorage.clear()
  resetJourneyStorageMemory()
})

/** Launch, swap and reveal: the visitor is flying. */
const fly = () => {
  state().launch()
  state().swapped()
  state().revealed()
}

describe('the start', () => {
  test('starts on the hero, Observatory scene, high chase, nothing remembered', () => {
    expect(state()).toMatchObject({
      scene: 'observatory',
      phase: 'hero',
      warp: null,
      camera: 'high',
      autopilot: { open: false, target: null },
      inRange: null,
      last: null,
      hinted: false,
      launchedFromHero: false,
    })
  })

  test('reads the remembered camera and hint', () => {
    localStorage.setItem('sp:camera', 'chase')
    localStorage.setItem('sp:hints', '["flight"]')
    const fresh = createJourneyStore().getState()
    expect(fresh.camera).toBe('chase')
    expect(fresh.hinted).toBe(true)
  })
})

describe('launch and return', () => {
  test('launch: hero → warping out, launched from the hero', () => {
    state().launch()
    expect(state()).toMatchObject({
      phase: 'warping',
      scene: 'observatory',
      launchedFromHero: true,
    })
    expect(state().warp).toEqual({ direction: 'out', crossfade: false })
  })

  test('launch does nothing outside the hero (a second press during the warp)', () => {
    state().launch()
    const before = state().warp
    state().launch()
    expect(state().warp).toBe(before)
  })

  test('swapped flips the scene at the swap point', () => {
    state().launch()
    state().swapped()
    expect(state().scene).toBe('system')
  })

  test('the first reveal opens the autopilot with the hint and remembers the hint', () => {
    fly()
    expect(state()).toMatchObject({ phase: 'flying', warp: null, hinted: true })
    expect(state().autopilot.open).toBe(true)
    expect(JSON.parse(localStorage.getItem('sp:hints') ?? '[]')).toEqual(['flight'])
  })

  test('later reveals start with the autopilot folded', () => {
    localStorage.setItem('sp:hints', '["flight"]')
    store = createJourneyStore()
    fly()
    expect(state().autopilot.open).toBe(false)
  })

  test('fly from a range: back to flying, out of the range, folded (data-model: fly → flying)', () => {
    fly()
    state().enterRange('/now')
    state().fly('/about')
    expect(state()).toMatchObject({ phase: 'flying', inRange: null })
    expect(state().autopilot).toEqual({ open: false, target: '/about' })
  })

  test('returnToHero: flying → returning, ending any autopilot flight', () => {
    fly()
    state().fly('/about')
    state().returnToHero()
    expect(state()).toMatchObject({ phase: 'returning', inRange: null })
    expect(state().autopilot.target).toBeNull()
    expect(state().warp).toEqual({ direction: 'back', crossfade: false })
    state().swapped()
    expect(state().scene).toBe('observatory')
    state().revealed()
    expect(state()).toMatchObject({ phase: 'hero', warp: null })
  })

  test('returnToHero does nothing on the hero', () => {
    state().returnToHero()
    expect(state().phase).toBe('hero')
  })

  test('reduced motion makes the warp a crossfade', () => {
    state().launch({ crossfade: true })
    expect(state().warp).toEqual({ direction: 'out', crossfade: true })
  })
})

describe('Continue flight', () => {
  test('crossfades in, then the autopilot targets the last destination', () => {
    state().continueFlight('/projects/project-1')
    expect(state()).toMatchObject({
      phase: 'warping',
      launchedFromHero: true,
      last: '/projects/project-1',
    })
    expect(state().warp).toEqual({ direction: 'out', crossfade: true })
    state().swapped()
    state().revealed()
    expect(state().autopilot).toEqual({ open: false, target: '/projects/project-1' })
  })
})

describe('in flight', () => {
  beforeEach(fly)

  test('enterRange and leaveRange move between flying and approaching, and remember the last', () => {
    state().enterRange('/about')
    expect(state()).toMatchObject({ phase: 'approaching', inRange: '/about', last: '/about' })
    expect(localStorage.getItem('sp:last')).toBe('/about')
    state().leaveRange()
    expect(state()).toMatchObject({ phase: 'flying', inRange: null, last: '/about' })
  })

  test('fly closes the menu and sets the target; arrive ends it in range', () => {
    state().fly('/now')
    expect(state().autopilot).toEqual({ open: false, target: '/now' })
    state().arrive('/now')
    expect(state()).toMatchObject({ phase: 'approaching', inRange: '/now', last: '/now' })
    expect(state().autopilot.target).toBeNull()
  })

  test('takeControl hands the ship back (D-077)', () => {
    state().fly('/now')
    state().takeControl()
    expect(state().autopilot.target).toBeNull()
    expect(state().phase).toBe('flying')
  })

  test('toggleAutopilot opens and closes the menu', () => {
    const open = state().autopilot.open
    state().toggleAutopilot()
    expect(state().autopilot.open).toBe(!open)
    state().toggleAutopilot(true)
    expect(state().autopilot.open).toBe(true)
  })

  test('park and unpark keep the flight (Land and Terminal stand-ins)', () => {
    state().enterRange('/about')
    state().park()
    expect(state().phase).toBe('parked')
    state().unpark()
    expect(state().phase).toBe('approaching')
  })

  test('arriving at / while parked swaps back to the hero with no warp', () => {
    state().park()
    state().returnHidden()
    expect(state()).toMatchObject({ phase: 'hero', scene: 'observatory', warp: null })
  })
})

describe('the camera', () => {
  test('nextCamera goes top → chase → high → top and persists', () => {
    state().setCamera('top')
    state().nextCamera()
    expect(state().camera).toBe('chase')
    state().nextCamera()
    expect(state().camera).toBe('high')
    state().nextCamera()
    expect(state().camera).toBe('top')
    expect(localStorage.getItem('sp:camera')).toBe('top')
  })
})

describe('reset', () => {
  test('after a failure, back to the hero; the camera, last and hint stay', () => {
    fly()
    state().enterRange('/about')
    state().setCamera('chase')
    state().reset()
    expect(state()).toMatchObject({
      scene: 'observatory',
      phase: 'hero',
      warp: null,
      inRange: null,
      camera: 'chase',
      last: '/about',
      hinted: true,
      launchedFromHero: false,
    })
    expect(state().autopilot).toEqual({ open: false, target: null })
  })
})
