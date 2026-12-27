import { describe, expect, test } from 'vitest'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  createWarp,
  skipWarp,
  stepWarp,
  warpFrame,
  type WarpRun,
} from '../../src/universe/logic/warp.ts'

// data-model.md › Warp; research R3; SC-001.
const W = motion.warp
const D = motion.duration

/** Steps a run in 16 ms frames until it is done; returns the events in order with their times. */
function play(run: WarpRun, readyAt = 0, limit = 10_000) {
  const events: { at: number; swap?: true; revealed?: true; done?: true }[] = []
  let at = 0
  while (run.stage !== 'done' && at < limit) {
    at += 16
    const e = stepWarp(run, 16, at >= readyAt)
    if (e.swap || e.revealed || e.done) events.push({ at, ...e })
  }
  return { events, at }
}

describe('the launch warp', () => {
  test('lasts duration.warp in all, reveal included (SC-001)', () => {
    const { at } = play(createWarp('out', false))
    expect(Math.abs(at - D.warp)).toBeLessThanOrEqual(32)
  })

  test('swaps at warp.swap of the streak part, then reveals, then ends', () => {
    const { events } = play(createWarp('out', false))
    const run = D.warp - D.warpFlash
    expect(events.map((e) => Object.keys(e).filter((k) => k !== 'at')[0])).toEqual([
      'swap',
      'revealed',
      'done',
    ])
    expect(Math.abs(events[0]!.at - run * W.swap)).toBeLessThanOrEqual(16)
    expect(Math.abs(events[1]!.at - run)).toBeLessThanOrEqual(16)
  })

  test('the wash rises and the camera tilts up before the swap', () => {
    const run = createWarp('out', false)
    stepWarp(run, (D.warp - D.warpFlash) * W.swap * 0.5, true)
    const f = warpFrame(run)
    expect(f.wash).toBeGreaterThan(0)
    expect(f.wash).toBeLessThan(W.wash)
    expect(f.tilt).toBeGreaterThan(0)
    expect(f.streaks).toBe(true)
  })

  test('the flash rises from warp.flash and fades during the reveal', () => {
    const run = createWarp('out', false)
    const streak = D.warp - D.warpFlash
    stepWarp(run, streak * 0.99, true)
    expect(warpFrame(run).flash).toBeGreaterThan(0)
    stepWarp(run, streak * 0.02, true)
    const atReveal = warpFrame(run).flash
    stepWarp(run, D.warpFlash / 2, true)
    expect(warpFrame(run).flash).toBeLessThan(atReveal)
    expect(warpFrame(run).streaks).toBe(false)
  })

  test('holds at full streaks until the new scene is ready, then reveals', () => {
    const run = createWarp('out', false)
    const { events } = play(run, 5000)
    const revealed = events.find((e) => e.revealed)
    expect(revealed!.at).toBeGreaterThanOrEqual(5000)
  })

  test('a skip before the swap swaps at once and goes to the reveal', () => {
    const run = createWarp('out', false)
    stepWarp(run, 50, true)
    const e = skipWarp(run)
    expect(e.swap).toBe(true)
    const next = stepWarp(run, 16, true)
    expect(next.revealed).toBe(true)
  })

  test('a skip still waits for the new scene before the reveal', () => {
    const run = createWarp('out', false)
    skipWarp(run)
    expect(stepWarp(run, 16, false).revealed).toBeUndefined()
    expect(stepWarp(run, 16, true).revealed).toBe(true)
  })

  test('a second skip does nothing more', () => {
    const run = createWarp('out', false)
    skipWarp(run)
    expect(skipWarp(run)).toEqual({})
  })
})

describe('the return and the crossfade', () => {
  test('the return lasts duration.warpReturn and has no tilt', () => {
    const run = createWarp('back', false)
    stepWarp(run, 20, true)
    expect(warpFrame(run).tilt).toBe(0)
    const { at } = play(run)
    expect(Math.abs(at + 20 - D.warpReturn)).toBeLessThanOrEqual(32)
  })

  test('the crossfade lasts duration.reduced with the swap in the middle and no streaks', () => {
    const run = createWarp('out', true)
    stepWarp(run, 16, true)
    expect(warpFrame(run).streaks).toBe(false)
    const { events, at } = play(run)
    expect(Math.abs(at + 16 - D.reduced)).toBeLessThanOrEqual(32)
    expect(Math.abs(events[0]!.at + 16 - D.reduced / 2)).toBeLessThanOrEqual(16)
  })

  test('the crossfade never reveals in the step that swaps, even when the scene is ready', () => {
    const run = createWarp('out', true)
    const swap = stepWarp(run, D.reduced, true)
    expect(swap).toEqual({ swap: true })
    expect(stepWarp(run, 16, true).revealed).toBe(true)
  })

  test('while holding, the streaks keep flowing and the flash waits for the reveal', () => {
    const run = createWarp('out', false)
    skipWarp(run)
    stepWarp(run, 500, false)
    const frame = warpFrame(run)
    expect(frame.streaks).toBe(true)
    expect(frame.flash).toBe(0)
    expect(frame.drift).toBeCloseTo(0.5, 5)
  })
})

describe('the trip to the black hole and back (feature 006, D-116)', () => {
  test.each(['far', 'home'] as const)('%s: two seconds in all, with streaks and no tilt', (way) => {
    const run = createWarp(way, false)
    stepWarp(run, 400, true)
    expect(warpFrame(run)).toMatchObject({ streaks: true, tilt: 0 })
    expect(Math.abs(play(createWarp(way, false)).at - D.trip)).toBeLessThanOrEqual(32)
    expect(D.trip).toBe(2000)
  })

  test('reduced motion: one short crossfade; a skip ends the streaks at once', () => {
    expect(play(createWarp('far', true)).at).toBeLessThanOrEqual(D.reduced + 32)
    const run = createWarp('home', false)
    expect(skipWarp(run)).toEqual({ swap: true })
    expect(stepWarp(run, 16, true)).toEqual({ revealed: true })
  })
})
