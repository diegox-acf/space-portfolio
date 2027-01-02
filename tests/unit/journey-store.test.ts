// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { resetJourneyStorageMemory } from '../../src/state/journey-storage.ts'
import {
  createJourneyStore,
  inSky,
  onTrip,
  type JourneyStore,
} from '../../src/state/journey-store.ts'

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
  vi.unstubAllGlobals()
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

  test('on a phone the first reveal leaves the list closed: it would cover the joystick (FL15)', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)' }))
    fly()
    expect(state()).toMatchObject({ autopilot: { open: false, target: null }, hinted: true })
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

  test('fly closes the menu and sets the target; arrive lands there (D-089)', () => {
    state().fly('/now')
    expect(state().autopilot).toEqual({ open: false, target: '/now' })
    state().arrive('/now')
    expect(state()).toMatchObject({ phase: 'landing', at: '/now' })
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

const A = '/projects/project-1'
const B = '/projects/project-2'

describe('landing (data-model.md › Journey, US2)', () => {
  beforeEach(fly)
  const landed = (id = A) => {
    state().land(id)
    state().touchDown()
  }

  test('land from free flight or beside a destination; a second press does nothing', () => {
    state().land(A)
    expect(state()).toMatchObject({ phase: 'landing', at: A, inRange: null })
    expect(state().autopilot).toEqual({ open: false, target: null })
    state().land(B)
    expect(state()).toMatchObject({ phase: 'landing', at: A })
  })

  test('/dev/null is a place too (feature 006)', () => {
    state().land('/dev/null')
    expect(state()).toMatchObject({ phase: 'landing', at: '/dev/null' })
  })

  test('touchDown opens the card, and remembers the place', () => {
    landed()
    expect(state()).toMatchObject({ phase: 'landed', at: A, last: A, hasLanded: true })
    expect(localStorage.getItem('sp:last')).toBe(A)
  })

  test('takeOff and airborne: beside the destination again, with its prompt', () => {
    landed()
    state().takeOff()
    expect(state()).toMatchObject({ phase: 'takingOff', at: A })
    state().airborne()
    expect(state()).toMatchObject({ phase: 'approaching', at: null, inRange: A, wanted: null })
  })

  test('takeOff during a landing calls it off', () => {
    state().land(A)
    state().takeOff()
    state().airborne()
    expect(state()).toMatchObject({ phase: 'approaching', at: null, inRange: A, hasLanded: false })
  })

  test('called off, the place is still the last one, so its prompt stays', () => {
    fly()
    state().fly('/contact')
    state().arrive('/contact')
    state().takeOff()
    state().airborne()
    expect(state()).toMatchObject({ inRange: '/contact', last: '/contact' })
    expect(localStorage.getItem('sp:last')).toBe('/contact')
  })

  test('unpark with closing goes from the parked card straight to its take-off', () => {
    fly()
    state().land('/about')
    state().touchDown()
    state().park()
    const phases: string[] = []
    const stop = store.subscribe((s) => phases.push(s.phase))
    state().unpark({ closing: true })
    stop()
    expect(phases).toEqual(['takingOff'])
    expect(state().at).toBe('/about')
  })

  test('takeOff to the next mission flies there', () => {
    landed()
    state().takeOff(B)
    expect(state().wanted).toBe(B)
    state().airborne()
    expect(state()).toMatchObject({ phase: 'flying', at: null, inRange: null, wanted: B })
    expect(state().autopilot).toEqual({ open: false, target: B })
  })

  test('an autopilot arrival lands by itself (D-089)', () => {
    state().fly(A)
    state().arrive(A)
    expect(state()).toMatchObject({ phase: 'landing', at: A })
    expect(state().autopilot.target).toBeNull()
  })

  test('steering during the flight lands nothing, and drops what was wanted (D-077)', () => {
    landed()
    state().takeOff(B)
    state().airborne()
    state().takeControl()
    expect(state()).toMatchObject({ phase: 'flying', wanted: null })
    expect(state().autopilot.target).toBeNull()
  })

  test('want keeps only the last place asked for while something moves', () => {
    state().land(A)
    state().want(B)
    state().want('/about')
    expect(state().wanted).toBe('/about')
  })

  test('nothing else happens from the wrong phase', () => {
    state().touchDown()
    state().takeOff()
    state().airborne()
    expect(state()).toMatchObject({ phase: 'flying', at: null })
    landed()
    state().airborne()
    state().enterRange(B)
    state().leaveRange()
    state().fly(B)
    state().arrive(B)
    state().land(B)
    state().touchDown()
    expect(state()).toMatchObject({ phase: 'landed', at: A, inRange: null })
  })

  test('the autopilot and the camera stay as they are while a card is open (D-097)', () => {
    landed()
    const camera = state().camera
    state().toggleAutopilot(true)
    state().nextCamera()
    expect(state().autopilot.open).toBe(false)
    expect(state().camera).toBe(camera)
  })

  test('a parked card comes back open; a landing or take-off that was parked settles', () => {
    landed()
    state().park()
    expect(state().phase).toBe('parked')
    state().unpark()
    expect(state()).toMatchObject({ phase: 'landed', at: A })
    state().takeOff()
    state().park()
    state().unpark()
    expect(state()).toMatchObject({ phase: 'approaching', at: null, inRange: A })
    state().land(B)
    state().park()
    state().unpark()
    expect(state()).toMatchObject({ phase: 'approaching', at: null, inRange: B })
  })

  test('focus goes back to the autopilot when the landing began in the menu', () => {
    state().fly(A, 'autopilot')
    state().arrive(A)
    expect(state().returnFocus).toBe('autopilot')
    state().touchDown()
    state().takeOff()
    state().airborne()
    state().land(A)
    expect(state().returnFocus).toBe('flight')
  })

  test('the return to the hero starts from free flight, not from an open card', () => {
    landed()
    state().returnToHero()
    expect(state().phase).toBe('landed')
  })
})

describe('arriving by address (data-model.md › Journey, US3)', () => {
  test('printIn from the hero’s place on another address, then a landing with its card', () => {
    state().printIn(A, true)
    expect(state()).toMatchObject({ phase: 'printing', scene: 'system', at: A, printedIn: true })
    state().printed()
    expect(state()).toMatchObject({ phase: 'landed', at: A, last: A, hasLanded: true })
  })

  test('the first flight’s help comes after the first take-off', () => {
    state().printIn(A)
    state().printed()
    expect(state()).toMatchObject({ hinted: false })
    state().takeOff()
    state().airborne()
    expect(state()).toMatchObject({ phase: 'approaching', hinted: true })
    expect(state().autopilot.open).toBe(true)
    state().land(B)
    state().touchDown()
    state().takeOff()
    state().airborne()
    expect(state().autopilot.open).toBe(false)
  })

  test('printIn to free flight shows the first flight’s help as after a launch', () => {
    state().printIn(null)
    state().printed()
    expect(state()).toMatchObject({ phase: 'flying', at: null, hinted: true })
    expect(state().autopilot.open).toBe(true)
  })

  test('a visit that began on the hero did not begin by an address', () => {
    state().printIn(A)
    expect(state().printedIn).toBe(false)
  })

  test('printIn after a park beside a place keeps its land prompt', () => {
    fly()
    state().enterRange(A)
    state().park()
    state().printIn(null)
    state().printed()
    expect(state()).toMatchObject({ phase: 'approaching', inRange: A, parkedFrom: null })
  })

  test('printIn after a park on the way somewhere goes on there', () => {
    fly()
    state().fly(B)
    state().park()
    state().printIn(null)
    state().printed()
    expect(state()).toMatchObject({ phase: 'flying', autopilot: { target: B } })
  })

  test('printIn after a park resumes the flight, with nothing to land at', () => {
    fly()
    state().park()
    state().printIn(null)
    expect(state().phase).toBe('printing')
    state().printed()
    expect(state()).toMatchObject({ phase: 'flying', parkedFrom: null })
  })

  test('not while flying', () => {
    fly()
    state().printIn(A)
    expect(state().phase).toBe('flying')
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

// Feature 006, data-model.md › Steps.
describe('the black hole’s area', () => {
  const VOID = '/dev/null'
  beforeEach(fly)
  /** Beside the hole, in free flight. */
  const beside = () => {
    state().fly(VOID)
    state().depart()
    state().swapped()
    state().revealed()
    state().takeControl()
  }

  test('a pick there: the warp, the other area, and the autopilot goes on', () => {
    state().fly(VOID, 'autopilot')
    state().depart()
    expect(state()).toMatchObject({ phase: 'warping', area: 'system', returnFocus: 'autopilot' })
    expect(state().warp).toEqual({ direction: 'far', crossfade: false })
    expect(onTrip(state())).toBe(true)
    state().swapped()
    expect(state()).toMatchObject({ phase: 'warping', area: 'void', scene: 'system' })
    state().revealed()
    expect(state()).toMatchObject({ phase: 'flying', warp: null })
    expect(state().autopilot).toEqual({ open: false, target: VOID })
    state().arrive(VOID)
    state().touchDown()
    expect(state()).toMatchObject({ phase: 'landed', at: VOID, last: VOID, area: 'void' })
  })

  test('and home again, from its card', () => {
    beside()
    state().land(VOID)
    state().touchDown()
    state().takeOff(A)
    state().airborne()
    state().depart({ crossfade: true })
    expect(state().warp).toEqual({ direction: 'home', crossfade: true })
    state().swapped()
    state().revealed()
    expect(state()).toMatchObject({ area: 'system', phase: 'flying', autopilot: { target: A } })
  })

  test('no warp without a reason: nothing on offer, or the target is in this area', () => {
    state().depart()
    expect(state().phase).toBe('flying')
    state().fly(A)
    state().depart()
    expect(state().phase).toBe('flying')
  })

  test('by hand: the offer takes the ship, and leaves it in free flight', () => {
    state().setOffer('far')
    state().depart()
    expect(state()).toMatchObject({ phase: 'warping', offer: null })
    state().swapped()
    state().revealed()
    expect(state()).toMatchObject({ area: 'void', phase: 'flying', autopilot: { target: null } })
    expect(localStorage.getItem('sp:last')).toBeNull()
  })

  test('an offer ends with a pick, a landing or a range', () => {
    for (const end of [
      () => state().fly(A),
      () => state().land(A),
      () => state().enterRange(A),
      () => state().returnToHero(),
    ]) {
      store = createJourneyStore()
      fly()
      state().setOffer('far')
      end()
      expect(state().offer).toBeNull()
    }
  })

  test('another place picked during the warp: the ship goes there afterwards (V6)', () => {
    state().fly(VOID)
    state().depart()
    state().fly(A, 'autopilot')
    expect(state()).toMatchObject({
      phase: 'warping',
      autopilot: { target: A },
      returnFocus: 'autopilot',
    })
    state().takeControl()
    expect(state().autopilot.target).toBeNull()
  })

  test('Continue flight to the black hole leads straight there (V9)', () => {
    store = createJourneyStore()
    state().continueFlight(VOID)
    state().swapped()
    expect(state()).toMatchObject({ scene: 'system', area: 'void' })
    state().revealed()
    expect(state()).toMatchObject({ phase: 'flying', area: 'void', autopilot: { target: VOID } })
  })

  test('printing in: the area of the place; a paused flight stays in its own', () => {
    state().park()
    state().printIn(VOID)
    expect(state().area).toBe('void')
    state().printed()
    state().park()
    state().printIn(A)
    expect(state().area).toBe('system')
    store = createJourneyStore()
    fly()
    beside()
    state().park()
    state().printIn(null)
    expect(state().area).toBe('void')
    state().printed()
    state().land(VOID)
    state().touchDown()
    state().park()
    state().printIn(null)
    expect(state().area).toBe('system')
  })

  test('going back to the hero ends in the solar system', () => {
    beside()
    state().returnToHero()
    state().swapped()
    state().revealed()
    expect(state()).toMatchObject({ phase: 'hero', area: 'system' })
    fly()
    beside()
    state().park()
    state().returnHidden()
    expect(state().area).toBe('system')
    fly()
    beside()
    state().reset()
    expect(state().area).toBe('system')
  })

  test('the trap: it pulls, has the ship, and lets it go beside Earth', () => {
    beside()
    localStorage.removeItem('sp:last')
    const { last } = state()
    state().fall()
    expect(state()).toMatchObject({ phase: 'flying', falling: true, inRange: null, offer: null })
    state().toggleAutopilot(true)
    state().caught()
    expect(state()).toMatchObject({ phase: 'trapped', falling: false, area: 'void' })
    expect(state().autopilot).toEqual({ open: false, target: null })
    state().toggleAutopilot(true)
    expect(state().autopilot.open).toBe(false)
    state().sent()
    expect(state()).toMatchObject({ phase: 'trapped', area: 'system' })
    state().released()
    expect(state()).toMatchObject({ phase: 'flying', freed: 1, area: 'system', last })
    expect(localStorage.getItem('sp:last')).toBeNull()
  })

  test('it never pulls in the solar system, or with the autopilot on', () => {
    state().fall()
    expect(state().falling).toBe(false)
    beside()
    state().fly(VOID)
    state().fall()
    expect(state().falling).toBe(false)
    state().caught()
    expect(state().phase).toBe('flying')
  })

  test('a pick gets the ship out; so does the Observatory; a pause keeps the fall', () => {
    beside()
    state().fall()
    state().fly(A)
    expect(state()).toMatchObject({ falling: false, autopilot: { target: A } })
    state().takeControl()
    state().fall()
    state().park()
    state().unpark()
    expect(state()).toMatchObject({ phase: 'flying', falling: true })
    state().park()
    state().printIn(null)
    state().printed()
    expect(state()).toMatchObject({ phase: 'flying', falling: true, area: 'void' })
    state().returnToHero()
    expect(state()).toMatchObject({ phase: 'returning', falling: false })
  })

  test('a place picked during S2 waits for its end', () => {
    beside()
    state().fall()
    state().caught()
    state().fly(A)
    expect(state()).toMatchObject({ phase: 'trapped', autopilot: { target: A } })
    state().sent()
    state().released()
    expect(state()).toMatchObject({ phase: 'flying', autopilot: { target: A } })
  })
})

describe("tonight's sky (feature 009, data-model.md › Journey)", () => {
  const enter = () => {
    state().turnIn()
    state().turned()
  }

  test('there and back; the scene stays the Observatory', () => {
    state().turnIn()
    expect(state()).toMatchObject({ phase: 'turning', turn: 'in', scene: 'observatory' })
    state().turned()
    expect(state()).toMatchObject({ phase: 'sky', turn: null, scene: 'observatory' })
    state().turnBack()
    expect(state()).toMatchObject({ phase: 'turning', turn: 'out' })
    state().turned()
    expect(state()).toMatchObject({ phase: 'hero', turn: null })
  })

  test('turned round in the middle, both ways', () => {
    state().turnIn()
    state().turnBack()
    expect(state().turn).toBe('out')
    state().turnIn()
    expect(state().turn).toBe('in')
    state().turnBack()
    state().turned()
    expect(state().phase).toBe('hero')
  })

  test('nothing else starts there: no launch, landing, park or return', () => {
    for (const reach of [() => state().turnIn(), () => state().turned()]) {
      reach()
      const { phase } = state()
      state().launch()
      state().park()
      state().land('/contact')
      state().fly('/contact')
      state().returnToHero()
      state().returnHidden()
      state().printIn(null)
      expect(state().phase).toBe(phase)
    }
    state().turnIn()
    expect(state().phase).toBe('sky')
  })

  test('no turn from the flight or a warp', () => {
    state().launch()
    state().turnIn()
    expect(state().phase).toBe('warping')
    state().swapped()
    state().revealed()
    state().turnIn()
    state().turnBack()
    state().turned()
    expect(state().phase).toBe('flying')
  })

  test('the trip home can end in the sky, and the next one ends on the hill again (K11)', () => {
    fly()
    state().returnToHero({ to: 'sky' })
    expect(state()).toMatchObject({ phase: 'returning', homeTo: 'sky' })
    state().swapped()
    state().revealed()
    expect(state()).toMatchObject({ phase: 'sky', homeTo: 'hero', scene: 'observatory' })
    state().turnBack()
    state().turned()
    fly()
    state().returnToHero()
    state().swapped()
    state().revealed()
    expect(state().phase).toBe('hero')
  })

  test('its files fail on the way: the trip ends on the hill (K14)', () => {
    fly()
    state().returnToHero({ to: 'sky' })
    state().hillOnly()
    state().swapped()
    state().revealed()
    expect(state()).toMatchObject({ phase: 'hero', homeTo: 'hero' })
    state().printSky()
    state().hillOnly()
    expect(state().homeTo).toBe('sky')
  })

  test('arriving by address, before anything has shown or later (K6, K8)', () => {
    state().printSky(true)
    expect(state()).toMatchObject({ phase: 'printing', scene: 'observatory', printedIn: true })
    expect(inSky(state())).toBe(true)
    state().printed()
    expect(state()).toMatchObject({ phase: 'sky', homeTo: 'hero' })
    state().leaveSky()
    state().printSky()
    state().printed()
    expect(state().phase).toBe('sky')
  })

  test('from a paused flight the flight ends', () => {
    fly()
    state().land('/contact')
    state().touchDown()
    state().park()
    state().printSky()
    expect(state()).toMatchObject({ at: null, parkedFrom: null, scene: 'observatory' })
    state().printed()
    expect(state().phase).toBe('sky')
  })

  test('another page opened: the hill is back, also from the middle of the turn', () => {
    state().turnIn()
    state().leaveSky()
    expect(state()).toMatchObject({ phase: 'hero', turn: null })
    enter()
    state().leaveSky()
    expect(state().phase).toBe('hero')
    state().printSky()
    state().leaveSky()
    expect(state()).toMatchObject({ phase: 'hero', homeTo: 'hero' })
    fly()
    state().leaveSky()
    expect(state().phase).toBe('flying')
  })

  test('open /about in the terminal flies there, as from the hero', () => {
    enter()
    state().continueFlight('/about')
    expect(state()).toMatchObject({ phase: 'warping', continueTo: '/about' })
  })

  test('a failure resets it', () => {
    state().turnIn()
    state().reset()
    expect(state()).toMatchObject({ phase: 'hero', turn: null, homeTo: 'hero' })
  })
})

describe('beyond the edge (feature 011, data-model.md › Journey)', () => {
  const PLANET = '.planet-404'
  beforeEach(fly)

  test('through and back in; once each', () => {
    expect(state().outside).toBeNull()
    state().passed()
    expect(state()).toMatchObject({ outside: 'through', phase: 'flying' })
    state().inside()
    expect(state().outside).toBeNull()
  })

  test('only in flight, in the solar system', () => {
    state().returnToHero()
    state().passed()
    expect(state().outside).toBeNull()
    state().swapped()
    state().revealed()
    state().passed()
    expect(state().outside).toBeNull()
  })

  test('landing on the planet is an ordinary landing, but it is never the last place (FR-009)', () => {
    state().fly('/about')
    state().arrive('/about')
    state().touchDown()
    state().takeOff()
    state().airborne()
    state().passed()
    state().enterRange(PLANET)
    expect(state()).toMatchObject({ phase: 'approaching', inRange: PLANET, last: '/about' })
    state().land(PLANET)
    state().touchDown()
    expect(state()).toMatchObject({ phase: 'landed', at: PLANET, last: '/about', hasLanded: true })
    state().takeOff()
    state().airborne()
    expect(state()).toMatchObject({
      phase: 'approaching',
      inRange: PLANET,
      last: '/about',
      outside: 'through',
    })
    expect(localStorage.getItem('sp:last')).toBe('/about')
  })

  test('a pause keeps it, also behind another page', () => {
    state().passed()
    state().park()
    expect(state().outside).toBe('through')
    state().unpark()
    expect(state().outside).toBe('through')
    state().park()
    state().printIn(null)
    state().printed()
    expect(state()).toMatchObject({ phase: 'flying', outside: 'through' })
  })

  test('free flight after a pause with its card open: the ship is still out there', () => {
    state().passed()
    state().enterRange(PLANET)
    state().land(PLANET)
    state().touchDown()
    state().park()
    state().printIn(null)
    state().printed()
    expect(state()).toMatchObject({ phase: 'flying', outside: 'through' })
  })

  test('a place printed in by its address is inside again', () => {
    state().passed()
    state().park()
    state().printIn('/about')
    expect(state().outside).toBeNull()
  })

  test('it goes once the way back is covered, not at the press', () => {
    state().passed()
    state().returnToHero()
    expect(state().outside).toBe('through')
    state().swapped()
    expect(state().outside).toBeNull()
  })

  test('a trip to the black hole ends it', () => {
    state().passed()
    state().fly('/dev/null')
    state().depart()
    expect(state().outside).toBe('through')
    state().swapped()
    expect(state()).toMatchObject({ area: 'void', outside: null })
    state().revealed()
    state().passed()
    expect(state().outside).toBeNull()
  })

  test('the hero while parked, and a failure, clear it', () => {
    state().passed()
    state().park()
    state().returnHidden()
    expect(state().outside).toBeNull()
    fly()
    state().passed()
    state().reset()
    expect(state().outside).toBeNull()
  })
})

describe('lost in space (feature 011, not-found.md; data-model.md › Journey)', () => {
  const PLANET = '.planet-404'
  const lost = () => {
    state().printLost(true)
    state().printed()
  }

  test('a wrong address prints in beside the planet, in free flight', () => {
    state().printLost(true)
    expect(state()).toMatchObject({
      phase: 'printing',
      scene: 'system',
      area: 'system',
      outside: 'lost',
      at: null,
      printedIn: true,
    })
    state().printed()
    expect(state()).toMatchObject({ phase: 'flying', outside: 'lost', at: null })
  })

  test('the first flight’s help waits for the flight home: nothing stands in front of the box', () => {
    lost()
    expect(state()).toMatchObject({ autopilot: { open: false, target: null }, hinted: false })
    state().flyHome()
    state().inside()
    state().arrive('home')
    expect(state()).toMatchObject({ autopilot: { open: true, target: null }, hinted: true })
  })

  test('a paused flight is left for it, and its card too (N4)', () => {
    fly()
    state().fly('/about')
    state().arrive('/about')
    state().touchDown()
    state().park()
    state().printLost()
    expect(state()).toMatchObject({
      phase: 'printing',
      outside: 'lost',
      at: null,
      inRange: null,
      parkedFrom: null,
      printedIn: false,
    })
  })

  test('not from the middle of a flight', () => {
    fly()
    state().printLost()
    expect(state()).toMatchObject({ phase: 'flying', outside: null })
  })

  test('Autopilot home ends in free flight: nothing lands, nothing is remembered (N6)', () => {
    lost()
    state().flyHome()
    expect(state()).toMatchObject({
      phase: 'flying',
      outside: 'lost',
      autopilot: { open: false, target: 'home' },
    })
    state().inside()
    expect(state().outside).toBeNull()
    state().arrive('home')
    expect(state()).toMatchObject({ phase: 'flying', at: null, inRange: null, last: null })
    expect(state().autopilot.target).toBeNull()
    expect(localStorage.getItem('sp:last')).toBeNull()
  })

  test('steering on the way home: still lost outside the edge, not inside (N7, N8)', () => {
    lost()
    state().flyHome()
    state().takeControl()
    expect(state()).toMatchObject({ outside: 'lost', autopilot: { target: null } })
    state().inside()
    expect(state().outside).toBeNull()
  })

  test('only who is lost flies home', () => {
    fly()
    state().flyHome()
    expect(state().autopilot.target).toBeNull()
    state().passed()
    state().flyHome()
    expect(state().autopilot.target).toBeNull()
  })

  test('the planet can’t be landed on by flying up to it (N10, FR-021)', () => {
    lost()
    state().enterRange(PLANET)
    expect(state()).toMatchObject({ phase: 'flying', inRange: null })
  })

  test('asked for by name, it is there like any place (FR-021)', () => {
    lost()
    state().fly(PLANET)
    expect(state()).toMatchObject({ outside: 'through', autopilot: { target: PLANET } })
    state().arrive(PLANET)
    state().touchDown()
    expect(state()).toMatchObject({ phase: 'landed', at: PLANET })
  })

  test('another place picked: lost until the ship is inside (N11)', () => {
    lost()
    state().fly('/about')
    expect(state()).toMatchObject({ outside: 'lost', autopilot: { target: '/about' } })
  })

  test('a pause keeps it (N12)', () => {
    lost()
    state().park()
    state().unpark()
    expect(state()).toMatchObject({ phase: 'flying', outside: 'lost' })
  })
})
