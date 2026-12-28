import { beforeEach, describe, expect, test } from 'vitest'
import { skyMotion } from '../../tokens/generated/sky.ts'
import { createView, type View } from '../../src/universe/sky/view.ts'

// data-model.md › View (FR-016, FR-017, FR-019, FR-030, SC-005).
const ROOM = 50
let view: View
let now: number
/** Runs frames of 16 ms; answers whether a hand's move came to rest in one of them. */
const run = (ms: number, reduced = false) => {
  let rested = false
  for (const end = now + ms; now < end; now += 16) rested = view.frame(now, reduced) || rested
  return rested
}
beforeEach(() => {
  view = createView()
  view.open(40, false)
  view.within(ROOM)
  now = 1000
  run(3000)
})

describe('turning', () => {
  test('twelve steps lead once round, to the same direction', () => {
    const before = view.az()
    for (let i = 0; i < 12; i++) {
      view.step(30, 0, false)
      run(skyMotion.step + 32)
    }
    expect(view.turn).toBeCloseTo(360, 6)
    expect((view.az() - before) % 360).toBeCloseTo(0, 6)
  })

  test('a drag has no end either way', () => {
    view.hold()
    for (let i = 0; i < 100; i++) view.drag(-10, 0)
    expect(view.turn).toBe(-1000)
  })

  test('a step slides, and steps pressed quickly add up', () => {
    view.step(30, 0, false)
    run(100)
    expect(view.turn).toBeGreaterThan(0)
    expect(view.turn).toBeLessThan(30)
    expect(view.stepping()).toBe(true)
    view.step(30, 0, false)
    expect(view.target().turn).toBe(60)
    run(skyMotion.step + 32)
    expect(view.turn).toBeCloseTo(60, 6)
    expect(view.stepping()).toBe(false)
  })

  test('with reduced motion a step is there at once', () => {
    view.step(-30, 20, true)
    expect([view.turn, view.up]).toEqual([-30, 20])
    expect(view.stepping()).toBe(false)
  })
})

describe('up and down', () => {
  test('no lower than the opening view, no higher than the top', () => {
    view.hold()
    view.drag(0, -5)
    expect(view.up).toBe(0)
    view.drag(0, 400)
    expect(view.up).toBe(ROOM)
  })

  test('a step up at the top says so, and stays', () => {
    expect(view.step(0, 20, true)).toBe('moved')
    expect(view.step(0, 20, true)).toBe('moved')
    expect(view.step(0, 20, true)).toBe('moved')
    expect(view.up).toBe(ROOM)
    expect(view.step(0, 20, true)).toBe('top')
    expect(view.up).toBe(ROOM)
    expect(view.step(0, -20, true)).toBe('moved')
  })

  test('a glide reaches the top softly: slower and slower, without a jolt', () => {
    view.hold()
    view.drag(0, ROOM - 6)
    view.release(0, 0.1)
    const steps: number[] = []
    for (let i = 0; i < 60; i++) {
      const before = view.up
      run(16)
      steps.push(view.up - before)
    }
    expect(view.up).toBeLessThanOrEqual(ROOM)
    expect(view.up).toBeGreaterThan(ROOM - 1)
    for (let i = 2; i < steps.length; i++)
      expect(steps[i]!).toBeLessThanOrEqual(steps[i - 1]! + 1e-9)
  })

  test('another window size keeps the direction, as far as it goes there', () => {
    view.step(30, 20, true)
    view.within(ROOM - 10)
    expect([view.turn, view.up]).toEqual([30, 20])
    view.within(12)
    expect(view.up).toBe(12)
  })
})

describe('letting go', () => {
  test('it glides on a little, never faster than the limit, and rests once', () => {
    view.hold()
    view.drag(5, 0)
    view.release(9, 0)
    expect(run(2000)).toBe(true)
    const { decay, max } = skyMotion.glide
    expect(view.turn).toBeGreaterThan(5 + max * decay * 0.9)
    expect(view.turn).toBeLessThanOrEqual(5 + max * decay)
    expect(run(2000)).toBe(false)
  })

  test('let go slowly, it stays where it is and rests at once', () => {
    view.hold()
    view.drag(5, 0)
    view.release(0.01, 0)
    expect(run(32)).toBe(true)
    expect(view.turn).toBe(5)
  })

  test('taking hold again stops the glide', () => {
    view.hold()
    view.drag(5, 0)
    view.release(0.1, 0)
    run(64)
    view.hold()
    const { turn } = view
    expect(run(500)).toBe(false)
    expect(view.turn).toBe(turn)
    view.release(0, 0)
    expect(run(32)).toBe(true)
  })

  test('a press that stops a step half-way tells where the view is now', () => {
    view.step(30, 0, false)
    run(100)
    view.hold()
    expect(run(100)).toBe(false)
    view.release(0, 0)
    expect(run(32)).toBe(true)
    expect(view.turn).toBeLessThan(30)
  })

  test('the way back ends every move, and nothing is told', () => {
    view.hold()
    view.drag(5, 0)
    view.release(0.1, 0)
    run(64)
    view.still()
    const { turn } = view
    expect(run(500)).toBe(false)
    expect(view.turn).toBe(turn)
  })

  test('a press that moves nothing says nothing, and neither does a step', () => {
    view.hold()
    view.release(0, 0)
    expect(run(100)).toBe(false)
    view.step(30, 0, false)
    expect(run(1000)).toBe(false)
  })
})

describe('the names', () => {
  test('they rise while the view moves, and fade after it rests', () => {
    expect(view.names).toBeLessThan(0.02)
    view.step(30, 0, false)
    run(700)
    expect(view.names).toBeGreaterThan(0.9)
    run(skyMotion.namesRest - 400)
    expect(view.names).toBeGreaterThan(0.9)
    run(1500)
    expect(view.names).toBeLessThan(0.02)
  })

  test('with reduced motion they are there or not', () => {
    view.step(30, 0, true)
    view.frame(now, true)
    expect(view.names).toBe(1)
    view.frame(now + skyMotion.namesRest + 1, true)
    expect(view.names).toBe(0)
    // Held still, one frame is all there is: it may come a little early, and still they go.
    view.step(30, 0, true)
    view.frame(now, true)
    view.rested()
    view.frame(now + skyMotion.namesRest - 5, true)
    expect(view.names).toBe(0)
  })

  test('they show on arriving', () => {
    view.open(40, false)
    run(500)
    expect(view.names).toBeGreaterThan(0.8)
  })

  test('with reduced motion the sky comes without a move, so they wait for one (SC-010)', () => {
    view.step(30, 0, true)
    view.frame(now, true)
    view.open(40, true)
    view.frame(now + 16, true)
    expect(view.names).toBe(0)
    view.step(30, 0, true)
    view.frame(now + 32, true)
    expect(view.names).toBe(1)
  })
})

test('it opens anew, toward the side where the planets are', () => {
  view.step(30, 20, true)
  view.open(-34, false)
  expect([view.front, view.turn, view.up]).toEqual([0, 0, 0])
  view.open(40, false)
  expect(view.az()).toBe(180)
})
