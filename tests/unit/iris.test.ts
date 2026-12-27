import { describe, expect, test } from 'vitest'
import { createIris, openness, stepIris, type IrisEvent } from '../../src/universe/logic/iris.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// Feature 006, trap.md › S2 (FR-018, FR-023).
const T = motion.trap

/** Every event with the millisecond it came at. */
function play(calm: boolean, step = 10) {
  const run = createIris(calm)
  const events: [IrisEvent, number][] = []
  const shown: number[] = [openness(run)]
  for (let at = step; at < 5000 && run.stage !== 'done'; at += step) {
    const event = stepIris(run, step)
    if (event) events.push([event, at])
    shown.push(openness(run))
  }
  return { events, shown, run }
}

describe('S2', () => {
  test('closes, holds for the words, opens', () => {
    const { events, shown, run } = play(false)
    expect(events).toEqual([
      ['closed', T.close],
      ['opens', T.close + T.hold],
      ['done', T.close + T.hold + T.open],
    ])
    expect(shown[0]).toBe(1)
    expect(shown.slice(65, 135).every((o) => o === 0)).toBe(true)
    expect(openness(run)).toBe(1)
    // Gathers speed on the way in, and eases out.
    expect(shown[32]).toBeGreaterThan(0.8)
    expect(shown[135 + 35]).toBeGreaterThan(0.8)
    expect(stepIris(run, 100)).toBeNull()
  })

  test('reduced motion: an even fade of 125 ms each way, and the words as long', () => {
    const { events, shown } = play(true, 5)
    expect(events).toEqual([
      ['closed', T.calm],
      ['opens', T.calm + T.hold],
      ['done', T.calm * 2 + T.hold],
    ])
    expect(shown[5]).toBeCloseTo(0.8)
    expect(2 * T.calm).toBeLessThanOrEqual(motion.duration.reduced)
  })

  test('a very long frame never skips a stage', () => {
    const run = createIris(false)
    expect([stepIris(run, 9000), openness(run)]).toEqual(['closed', 0])
    expect(stepIris(run, 16)).toBeNull()
    expect(stepIris(run, 9000)).toBe('opens')
    expect(stepIris(run, 9000)).toBe('done')
  })
})
