import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createChords, EACH } from '../../src/audio/chords.ts'
import { createEngine, makeNoise } from '../../src/audio/engine.ts'
import { FakeOutput, levelAt } from './support/audio.ts'

const noise = makeNoise()
let out: FakeOutput
let chords: ReturnType<typeof createChords>
beforeEach(() => {
  vi.useFakeTimers()
  out = new FakeOutput()
  chords = createChords(createEngine(out.asContext(), noise))
})
afterEach(() => vi.useRealTimers())

/** The page's time and the output's run on together. */
function pass(seconds: number) {
  for (let i = 0; i < seconds; i++) {
    vi.advanceTimersByTime(1000)
    out.runTo(out.currentTime + 1)
  }
}
const loudness = (at: number) =>
  out.sources.reduce(
    (sum, node) => sum + (node.startedAt! <= at && node.stopsAt > at ? levelAt(node, at) : 0),
    0,
  )

test('nothing is made before the sound is on', () => {
  pass(20)
  expect(out.sources).toHaveLength(0)
})

test('four slow chords, one after another, melting into each other without a gap', () => {
  chords.on(true)
  const heard: number[] = []
  for (let second = 0; second < EACH * 9; second++) {
    pass(1)
    if (second > 8) heard.push(loudness(out.currentTime))
  }
  expect(Math.min(...heard)).toBeGreaterThan(Math.max(...heard) * 0.4)
  const starts = [...new Set(out.sources.map((node) => node.startedAt!))]
  expect(starts[4]! - starts[0]!).toBeCloseTo(4 * EACH)
  const roots = (start: number) =>
    out.sources
      .filter((node) => node.startedAt === start)
      .map((node) => node.params.frequency!.value)
  expect(roots(starts[4]!)).toEqual(roots(starts[0]!))
  expect(roots(starts[1]!)).not.toEqual(roots(starts[0]!))
})

test('ended chords leave nothing behind: a long visit makes no more than a short one', () => {
  chords.on(true)
  pass(60)
  const early = out.left.length
  pass(600)
  expect(out.left.length).toBeLessThanOrEqual(early + 8)
})

describe('off', () => {
  test('fades, and stops making more', () => {
    chords.on(true)
    pass(10)
    chords.on(false)
    expect(loudness(out.currentTime + 1.5)).toBeLessThan(loudness(out.currentTime) * 0.02)
    const made = out.sources.length
    vi.advanceTimersByTime(60_000)
    expect(out.sources).toHaveLength(made)
    expect(vi.getTimerCount()).toBe(0)
  })

  test('and on again, it goes on where it was', () => {
    chords.on(true)
    pass(10)
    chords.on(false)
    // The output is suspended meanwhile: its time stands still.
    vi.advanceTimersByTime(300_000)
    chords.on(true)
    pass(4)
    expect(loudness(out.currentTime)).toBeGreaterThan(0.02)
  })

  test('twice on is once on', () => {
    chords.on(true)
    chords.on(true)
    expect(vi.getTimerCount()).toBe(1)
  })
})
