import { describe, expect, test } from 'vitest'
import {
  GLYPHS,
  IMPACT,
  LOOP,
  PULL_ORDER,
  advanceLoop,
  landAt,
  letterAt,
  loopAt,
  phaseAt,
  pullStart,
} from '../../src/universe/logic/loop.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// data-model.md › Name loop; the timetable in the heroLoop tokens (research R10, D-055).
const s = (ms: number) => ms / 1000
const L = motion.heroLoop
// Glyph indices in reading order: D I E G O ✦.
const SPARK = 5

describe('phaseAt', () => {
  test.each([
    [0, 'whole'],
    [s(L.readable) - 0.001, 'whole'],
    [s(L.readable), 'pull'],
    [s(L.pullEnd) - 0.001, 'pull'],
    [s(L.pullEnd), 'gone'],
    [s(L.goneEnd) - 0.001, 'gone'],
    [s(L.goneEnd), 'return'],
    [LOOP - 0.001, 'return'],
  ])('at %s s the phase is %s', (t, phase) => {
    expect(phaseAt(t)).toBe(phase)
  })
})

describe('the pull', () => {
  test('the ✦ goes first, then the letters nearest the hole: O, G, E, I, D', () => {
    expect(PULL_ORDER).toEqual([SPARK, 4, 3, 2, 1, 0])
    expect(pullStart(SPARK)).toBe(s(L.readable))
    const starts = PULL_ORDER.map(pullStart)
    expect(starts).toEqual([...starts].sort((a, b) => a - b))
    expect(starts[1]! - starts[0]!).toBeCloseTo(s(L.pullStep))
  })

  test('the last letter is gone when the pull ends', () => {
    expect(pullStart(0) + s(L.pullDuration)).toBeCloseTo(s(L.pullEnd))
  })

  test('each letter is hidden from the moment its drawn copy starts to move', () => {
    const i = 2
    expect(letterAt(i, pullStart(i) - 0.001)).toMatchObject({ state: 'home', hidden: false })
    expect(letterAt(i, pullStart(i))).toMatchObject({ state: 'pulled', hidden: true })
    expect(letterAt(i, pullStart(i) + s(L.pullDuration))).toMatchObject({ state: 'gone' })
  })

  test('the colour steps cream → sun → orange → red as the letter falls', () => {
    const i = 1
    const steps = Array.from({ length: 41 }, (_, n) =>
      letterAt(i, pullStart(i) + (n / 40) * s(L.pullDuration) * 0.999),
    ).map((letter) => letter.colour)
    expect(steps[0]).toBe(0)
    expect(steps.at(-1)).toBe(3)
    expect(steps).toEqual([...steps].sort((a, b) => a - b))
    expect(new Set(steps)).toEqual(new Set([0, 1, 2, 3]))
  })
})

describe('the return', () => {
  test('the rock lands at the impact; letters pop out from the middle', () => {
    expect(IMPACT).toBeCloseTo(s(L.rockStart + L.rockRun))
    expect(landAt(2)).toBe(landAt(3))
    expect(landAt(1)).toBe(landAt(4))
    expect(landAt(0)).toBe(landAt(SPARK))
    expect(landAt(2)).toBeLessThan(landAt(1))
    expect(landAt(1)).toBeLessThan(landAt(0))
    expect(landAt(2)).toBeCloseTo(IMPACT + s(L.landDelay))
  })

  test('the name is whole again by wholeBy', () => {
    for (let i = 0; i < GLYPHS; i++) expect(landAt(i)).toBeLessThanOrEqual(s(L.wholeBy))
    expect(loopAt(s(L.wholeBy)).letters.every((letter) => !letter.hidden)).toBe(true)
  })

  test('a letter is on its way back from the rock’s start until it lands', () => {
    expect(letterAt(0, s(L.rockStart))).toMatchObject({ state: 'returning', hidden: true })
    expect(letterAt(0, landAt(0))).toMatchObject({ state: 'home', hidden: false })
  })
})

test('the name is whole for at least a third of every loop (SC-003)', () => {
  let whole = 0
  const samples = 1200
  for (let n = 0; n < samples; n++) {
    if (loopAt((n / samples) * LOOP).letters.every((letter) => !letter.hidden)) whole++
  }
  expect(whole / samples).toBeGreaterThanOrEqual(1 / 3)
})

test('loopAt fills the object it is given, so the frame path allocates nothing', () => {
  const out = loopAt(0)
  expect(loopAt(6, out)).toBe(out)
  expect(out.phase).toBe('pull')
})

describe('advanceLoop', () => {
  test('wraps at the end of the loop', () => {
    expect(advanceLoop(LOOP - 0.1, 0.2, 1)).toBeCloseTo(0.1)
  })
  test('runs faster with the pull speed-up, clamped to 1–1.6', () => {
    expect(advanceLoop(1, 0.1, 1.6)).toBeCloseTo(1.16)
    expect(advanceLoop(1, 0.1, 3)).toBeCloseTo(1.16)
    expect(advanceLoop(1, 0.1, 0.2)).toBeCloseTo(1.1)
  })
})
