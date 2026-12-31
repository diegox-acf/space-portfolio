import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { advanceLoop, IMPACT, letterAt, LOOP, ROCK_START } from '../../src/universe/logic/loop.ts'
import { tellRound } from '../../src/universe/sound/round.ts'
import { listen, resetSound, type Report } from '../../src/state/sound.ts'

// contracts/moments.md › zip, asteroid, crack: what the hero's loop reports, frame by frame.
let heard: { what: Report; at: number }[]
let t: number
beforeEach(() => {
  resetSound()
  heard = []
  t = 0
  listen((what) => heard.push({ what, at: t }))
})
afterEach(resetSound)

/** Frames of `step` seconds, for so long. */
const run = (seconds: number, step = 1 / 60, scale = 1) => {
  for (let i = 0; i < Math.round(seconds / step); i++) {
    const from = t
    t = advanceLoop(t, step, scale)
    tellRound(from, t)
  }
}
const ROUND: Report[] = ['first', ...Array<Report>(5).fill('letter'), 'asteroid', 'crack']
const said = () => heard.map(({ what }) => what)

describe('a round of the letters', () => {
  test('the ✦ first, the other five, the asteroid and its crack', () => {
    run(LOOP - 0.1)
    expect(said()).toEqual(ROUND)
    expect(heard[6]!.at).toBeCloseTo(ROCK_START, 1)
    expect(heard[7]!.at).toBeCloseTo(IMPACT, 1)
  })

  test('each letter as it turns red, close to the hole', () => {
    run(LOOP - 0.1)
    for (const [i, glyph] of [5, 4, 3, 2, 1, 0].entries()) {
      const { at } = heard[i]!
      expect(letterAt(glyph, at).colour).toBe(3)
      expect(letterAt(glyph, at).state).toBe('pulled')
      expect(letterAt(glyph, at - 1 / 30).colour).toBe(2)
    }
  })

  test('every round once, over the loop’s end, also at the pull’s full speed and with slow frames', () => {
    run(LOOP * 3)
    expect(said()).toEqual([...ROUND, ...ROUND, ...ROUND])
    heard = []
    t = 0
    run((LOOP * 2) / 1.6, 0.25, 1.6)
    expect(said()).toEqual([...ROUND, ...ROUND])
  })

  test('nothing while the loop stands still, for the sky or off the screen', () => {
    run(ROCK_START - 0.001, ROCK_START - 0.001)
    heard = []
    tellRound(ROCK_START, ROCK_START)
    tellRound(IMPACT, IMPACT)
    expect(heard).toEqual([])
  })
})
