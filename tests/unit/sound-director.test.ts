// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createDirector, MOST } from '../../src/audio/director.ts'
import type { How, Name } from '../../src/audio/effects.ts'
import type { Voice } from '../../src/audio/engine.ts'
import { createJourneyStore, type JourneyStore } from '../../src/state/journey-store.ts'
import { hear, resetSound } from '../../src/state/sound.ts'
import { createTerminalStore, type TerminalStore } from '../../src/state/terminal-store.ts'
import { createVoidStore, type VoidStore } from '../../src/state/void-store.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// contracts/moments.md: when each sound starts and ends.
interface Played {
  name: Name
  how: How
  at: number
  faded: number | null
}
let time: number
let played: Played[]
let steps: number[]
let journey: JourneyStore
let terminal: TerminalStore
let meals: VoidStore
let director: ReturnType<typeof createDirector>
const D = motion.duration

/** How long a stand-in sound lasts. */
const LASTS: Partial<Record<Name, number>> = {
  launch: 3.2,
  trip: 2,
  turn: 1.3,
  land: 3,
  hum: Infinity,
  trap: Infinity,
}

beforeEach(() => {
  localStorage.clear()
  resetSound()
  time = 10
  played = []
  steps = []
  journey = createJourneyStore()
  terminal = createTerminalStore(() => true)
  meals = createVoidStore()
  director = createDirector(
    {
      now: () => time,
      ready: () => true,
      play: (name, how = {}) => {
        const entry: Played = { name, how, at: time, faded: null }
        let end = time + (LASTS[name] ?? 0.2)
        played.push(entry)
        return {
          get end() {
            return end
          },
          fade: (seconds: number) => {
            entry.faded = seconds
            end = Math.min(end, time + seconds)
          },
        } as Voice
      },
      stepBack: (seconds) => steps.push(seconds),
    },
    { journey, terminal, meals },
  )
  director.audible(true, 0)
})
afterEach(() => {
  director.end()
  delete document.documentElement.dataset.motion
})
const names = () => played.map(({ name }) => name)
const last = () => played.at(-1)!
const wait = (seconds: number) => (time += seconds)
const calm = () => (document.documentElement.dataset.motion = 'reduce')

const now = () => journey.getState()
/** In free flight, without what was heard on the way. */
const fly = () => {
  now().launch()
  wait(3)
  now().swapped()
  now().revealed()
  wait(1)
  played.length = steps.length = 0
}

describe('the launch and the trips', () => {
  test('the whoosh starts with the warp and is as long; the background steps back meanwhile', () => {
    now().launch()
    expect(names()).toEqual(['launch'])
    expect(last().how).toEqual({ length: D.warp / 1000 })
    expect(steps).toEqual([D.warp / 1000])
  })

  test('its phase changes at the flash: that is no early end', () => {
    now().launch()
    wait((D.warp - D.warpFlash) / 1000)
    now().swapped()
    now().revealed()
    expect(now().phase).toBe('flying')
    expect(played[0]!.faded).toBeNull()
    expect(steps).toHaveLength(1)
  })

  test('skipped, it fades at once, also while the next scene isn’t ready', () => {
    now().launch()
    wait(0.8)
    hear('skip')
    expect(last().faded).toBe(0.1)
    expect(steps.at(-1)).toBe(0)
  })

  test('cut off before the flash, it fades', () => {
    now().launch()
    wait(1)
    now().reset()
    expect(played[0]!.faded).toBe(0.1)
  })

  test('a slow scene: the sound ends by itself, and nothing more comes at the reveal', () => {
    now().launch()
    wait(9)
    now().swapped()
    now().revealed()
    expect(names()).toEqual(['launch'])
    expect(played[0]!.faded).toBeNull()
  })

  test('home and to the black hole: a trip as long as its warp', () => {
    fly()
    now().returnToHero()
    expect(last()).toMatchObject({ name: 'trip', how: { length: D.warpReturn / 1000 } })
    wait(3)
    now().swapped()
    now().revealed()
    fly()
    now().setOffer('far')
    now().depart()
    expect(last()).toMatchObject({ name: 'trip', how: { length: D.trip / 1000 } })
  })

  test('a crossfade is one breath, and the background stays', () => {
    now().launch({ crossfade: true })
    expect(last()).toMatchObject({ name: 'launch', how: { calm: true } })
    expect(steps).toEqual([])
  })
})

describe('the turn to the sky', () => {
  test('one way, and back again from the middle', () => {
    now().turnIn()
    expect(last()).toMatchObject({ name: 'turn', how: { back: false } })
    wait(0.5)
    now().turnBack()
    expect(played).toHaveLength(2)
    expect(played[0]!.faded).toBe(0.1)
    expect(last().how.back).toBe(true)
    wait(0.4)
    now().turned()
    expect(played[1]!.faded).toBe(0.1)
  })

  test('played to its end, it isn’t cut', () => {
    now().turnIn()
    wait(1.3)
    now().turned()
    expect(played).toHaveLength(1)
    expect(played[0]!.faded).toBeNull()
  })

  test('with reduced motion it is a breath', () => {
    calm()
    now().turnIn()
    expect(last().how.calm).toBe(true)
  })
})

describe('landing', () => {
  const thump = (motion.landing.shipGone * D.land) / 1000
  test('the thump comes when the ship is down, and the card with the card', () => {
    fly()
    now().land('/contact')
    expect(last()).toMatchObject({ name: 'land', how: { wait: thump } })
    wait(1.6)
    now().touchDown()
    expect(names()).toEqual(['land', 'cardOpen'])
    expect(played[0]!.faded).toBeNull()
    wait(5)
    now().takeOff()
    expect(last().name).toBe('cardClose')
  })

  test('called off before it touches down: no thump, and no card', () => {
    fly()
    now().land('/contact')
    wait(thump - 0.2)
    now().takeOff()
    expect(names()).toEqual(['land'])
    expect(played[0]!.faded).toBe(0)
  })

  test('called off just after: the thump was real', () => {
    fly()
    now().land('/contact')
    wait(thump + 0.1)
    now().takeOff()
    expect(played[0]!.faded).toBeNull()
  })

  test('with reduced motion the ship is down at once', () => {
    calm()
    fly()
    now().land('/contact')
    expect(last().how.wait).toBe(0)
  })

  test('a card printed in by its address opens with its sound', () => {
    now().printIn('/contact', true)
    now().printed()
    expect(names()).toEqual(['cardOpen'])
  })

  test('back from a page the card is simply there, and leaves without a sound too', () => {
    fly()
    now().land('/contact')
    now().touchDown()
    now().park()
    played.length = 0
    now().unpark()
    expect(now().phase).toBe('landed')
    expect(names()).toEqual([])
    now().park()
    now().unpark({ closing: true })
    expect(now().phase).toBe('takingOff')
    expect(names()).toEqual([])
  })
})

describe('the gravity trap', () => {
  const nearTheHole = () => {
    now().printIn('/dev/null')
    now().printed()
    now().takeOff()
    now().airborne()
    wait(1)
    played.length = steps.length = 0
  }

  test('the rumble lasts as long as the fall; then the words', () => {
    nearTheHole()
    now().fall()
    expect(names()).toEqual(['trap'])
    expect(steps).toEqual([Infinity])
    wait(4)
    now().caught()
    expect(last().faded).toBe(0.6)
    expect(steps).toEqual([Infinity, 0])
    meals.getState().name(true)
    expect(names()).toEqual(['trap', 'collected'])
    meals.getState().name(false)
    expect(played).toHaveLength(2)
  })

  test('the autopilot frees the ship: it fades sooner', () => {
    nearTheHole()
    now().fall()
    wait(1)
    now().fly('/contact')
    expect(played[0]!.faded).toBe(0.3)
  })

  test('it waits under the terminal, where nothing moves', () => {
    nearTheHole()
    now().fall()
    terminal.getState().toggle()
    terminal.getState().filesHere()
    expect(played[0]!.faded).not.toBeNull()
    terminal.getState().close()
    terminal.getState().stepGone()
    terminal.getState().gone()
    expect(names().filter((name) => name === 'trap')).toHaveLength(2)
  })

  test('with reduced motion it is softer', () => {
    calm()
    nearTheHole()
    now().fall()
    expect(last().how.calm).toBe(true)
  })
})

describe('the terminal', () => {
  const open = () => {
    terminal.getState().toggle()
    terminal.getState().filesHere()
  }
  test('a switch and a hum; the switch again when it closes', () => {
    open()
    expect(terminal.getState().phase).toBe('open')
    expect(names().sort()).toEqual(['hum', 'switch'])
    wait(2)
    terminal.getState().close()
    terminal.getState().stepGone()
    expect(terminal.getState().phase).toBe('closing')
    expect(names().filter((name) => name === 'switch')).toHaveLength(2)
    expect(played.find(({ name }) => name === 'hum')!.faded).toBe(0.3)
  })

  test('files that never came make no sound', () => {
    terminal.getState().toggle()
    terminal.getState().loadFailed()
    expect(played).toEqual([])
  })

  test('muted and on again while it is open, the hum is back', () => {
    open()
    director.audible(false, 0.03)
    wait(5)
    director.audible(true, 0)
    expect(names().filter((name) => name === 'hum')).toHaveLength(2)
    expect(names().filter((name) => name === 'switch')).toHaveLength(1)
  })
})

describe('many at once (data-model.md › Moment)', () => {
  test('two of the same need their gap', () => {
    hear('press')
    wait(0.03)
    hear('press')
    wait(0.04)
    hear('press')
    expect(names()).toEqual(['press', 'press'])
    hear('key')
    wait(0.05)
    hear('key')
    expect(names().filter((name) => name === 'key')).toHaveLength(2)
  })

  test(`never more than ${MOST} at once; those over it are dropped, not kept for later`, () => {
    for (let i = 0; i < 80; i++) hear('zip')
    // The last four places are for what lasts: a movement, a landing, the trap and the hum.
    expect(played).toHaveLength(MOST - 4)
    now().launch()
    expect(last().name).toBe('launch')
    expect(played).toHaveLength(MOST - 3)
    wait(1)
    hear('zip')
    expect(played).toHaveLength(MOST - 2)
  })
})

describe('while it can’t be heard', () => {
  test('nothing plays, and nothing is made up for later', () => {
    director.audible(false, 0.3)
    now().launch()
    hear('press')
    director.audible(true, 0)
    expect(played).toEqual([])
  })

  test('what was playing fades with it, for the output stands still afterwards', () => {
    now().launch()
    wait(1)
    director.audible(false, 0.3)
    expect(played[0]!.faded).toBe(0.3)
    expect(steps.at(-1)).toBe(0)
    director.audible(true, 0)
    now().swapped()
    now().revealed()
    expect(played).toHaveLength(1)
  })
})

describe('the round of the letters (data-model.md › Round.state)', () => {
  const round = () => {
    hear('first')
    for (let i = 0; i < 5; i++) {
      wait(0.5)
      hear('letter')
    }
    wait(1)
    hear('asteroid')
    wait(0.6)
    hear('crack')
    wait(1)
  }
  test('one round is heard on arriving, the next ones not', () => {
    round()
    expect(names()).toEqual([...Array<Name>(6).fill('zip'), 'asteroid', 'crack'])
    round()
    expect(played).toHaveLength(8)
  })

  test('in the middle of a round it waits for the next one', () => {
    hear('letter')
    hear('asteroid')
    hear('crack')
    expect(played).toEqual([])
    round()
    expect(played).toHaveLength(8)
  })

  test('it waits until it can be heard', () => {
    director.audible(false, 0)
    round()
    director.audible(true, 0)
    round()
    expect(played).toHaveLength(8)
  })

  test('the crack ends it, heard or not', () => {
    hear('first')
    director.audible(false, 0)
    hear('crack')
    director.audible(true, 0)
    played.length = 0
    round()
    expect(played).toEqual([])
  })

  test('the asteroid falls silent when the hero is left; one that has flown by doesn’t matter', () => {
    hear('first')
    hear('asteroid')
    wait(0.2)
    now().launch()
    expect(played.find(({ name }) => name === 'asteroid')!.faded).toBe(0.1)
    now().reset()
    played.length = 0
    hear('first')
    hear('asteroid')
    now().turnIn()
    expect(played.find(({ name }) => name === 'asteroid')!.faded).toBe(0.1)
  })

  test('the hero is still drawn behind the warp and the turn: its round isn’t heard any more', () => {
    hear('first')
    now().launch()
    played.length = 0
    for (const what of ['letter', 'asteroid', 'crack', 'first', 'letter'] as const) hear(what)
    expect(played).toEqual([])
    now().reset()
    round()
    expect(played).toHaveLength(8)
  })

  test('back on the landing page from another page: that is an arrival too (D-147)', () => {
    round()
    played.length = 0
    hear('arrived')
    round()
    expect(played).toHaveLength(8)
  })

  test('leaving the hero and coming back brings another; the terminal doesn’t', () => {
    round()
    terminal.getState().toggle()
    terminal.getState().filesHere()
    terminal.getState().left()
    played.length = 0
    round()
    expect(played).toEqual([])
    now().turnIn()
    now().turned()
    now().turnBack()
    now().turned()
    played.length = 0
    round()
    expect(played).toHaveLength(8)
  })
})

test('ended, it hears nothing any more', () => {
  director.end()
  now().launch()
  hear('press')
  expect(played).toEqual([])
})

test('a sound that can’t be made harms nobody', () => {
  const broken = createDirector(
    {
      now: () => time,
      ready: () => true,
      play: () => {
        throw new Error('no sound')
      },
      stepBack: vi.fn(),
    },
    { journey, terminal, meals },
  )
  broken.audible(true, 0)
  expect(() => now().launch()).not.toThrow()
  expect(now().phase).toBe('warping')
  broken.end()
})
