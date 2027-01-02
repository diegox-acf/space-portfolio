import { describe, expect, test } from 'vitest'
import { motion } from '../../tokens/generated/tokens.ts'
import { createFlight, direction, stepFlight, type Body } from '../../src/universe/logic/flight.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// data-model.md › Flight state; research R6; D-079 (planar).
const F = motion.flight
const none: Body[] = []

/** Steps the flight for `seconds` in steps of `dt`. */
const run = (s: ReturnType<typeof createFlight>, seconds: number, dt = 1 / 60, bodies = none) => {
  for (let t = 0; t < seconds - 1e-9; t += dt) stepFlight(s, dt, bodies, false)
}

describe('stepFlight', () => {
  test('full thrust settles just above flight.max, as in the study; boost settles higher', () => {
    // The study's soft top speed: past max, the excess decays at e^(−3t) while thrust keeps adding.
    const settle = (max: number, accel: number) => [max, max + accel / 3 + 0.5]
    const s = createFlight(0, 0)
    s.input.thrust = 1
    run(s, 3)
    const [lo, hi] = settle(F.max, F.accel)
    expect(s.speed).toBeGreaterThan(lo!)
    expect(s.speed).toBeLessThan(hi!)
    const b = createFlight(0, 55)
    b.input.thrust = 1
    b.input.boost = true
    run(b, 3)
    const [blo, bhi] = settle(F.boostMax, F.accel * F.boostAccel)
    expect(b.speed).toBeGreaterThan(blo!)
    expect(b.speed).toBeLessThan(bhi!)
  })

  // Feature 013, research R4: a light push of the joystick stays slow, however long it lasts.
  test.each([false, true])(
    '`most` is the share of the top speed it may reach, boost %s',
    (boost) => {
      const s = createFlight(0, 55)
      Object.assign(s.input, { thrust: 0.2, most: 0.2, boost })
      run(s, 5)
      const top = boost ? F.boostMax : F.max
      expect(s.speed).toBeGreaterThan(top * 0.15)
      expect(s.speed).toBeLessThan(top * 0.3)
      // Slower again when the push gets lighter.
      s.speed = F.max
      run(s, 2)
      expect(s.speed).toBeLessThan(top * 0.3)
    },
  )

  test('without a knob nothing is held back: `most` is 1', () => {
    expect(createFlight(0, 0).input.most).toBe(1)
  })

  test('braking stops the ship, then backs it up slowly', () => {
    const s = createFlight(0, 0)
    s.speed = 10
    s.input.thrust = -1
    run(s, 4)
    expect(s.speed).toBeCloseTo(F.reverse, 5)
  })

  test('with no input the ship coasts and slows down', () => {
    const s = createFlight(0, 0)
    s.speed = 10
    run(s, 1)
    expect(s.speed).toBeLessThan(10)
    expect(s.speed).toBeGreaterThan(0)
  })

  test('it moves along its heading on the plane', () => {
    const s = createFlight(0, 0)
    s.speed = 10
    stepFlight(s, 0.05, none, false)
    const d = direction(0)
    expect(s.x).toBeCloseTo(d.x * 0.5, 1)
    expect(s.z).toBeCloseTo(d.z * 0.5, 1)
    expect(s).not.toHaveProperty('y')
  })

  test('turning changes the heading and banks into the turn', () => {
    const s = createFlight(0, 0)
    s.speed = 10
    s.input.turn = 1
    run(s, 0.5)
    expect(s.heading).toBeGreaterThan(0)
    expect(s.bank).toBeGreaterThan(0)
    expect(s.bank).toBeLessThanOrEqual(F.bank + 1e-9)
  })

  test('no banking under reduced motion', () => {
    const s = createFlight(0, 0)
    s.speed = 10
    s.input.turn = 1
    for (let i = 0; i < 30; i++) stepFlight(s, 1 / 60, none, true)
    expect(s.bank).toBe(0)
  })

  test('two half steps land close to one full step (frame-rate independent)', () => {
    const a = createFlight(0, 0)
    const b = createFlight(0, 0)
    for (const s of [a, b]) {
      s.input.thrust = 1
      s.input.turn = 0.5
    }
    run(a, 2, 1 / 30)
    run(b, 2, 1 / 60)
    expect(Math.abs(a.speed - b.speed)).toBeLessThan(0.2)
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.5)
  })

  test('past the soft edge the ship slows and turns back toward the sun, never past the hard limit', () => {
    const s = createFlight(0, -(LAYOUT.edge - 1))
    s.heading = 0 // −z: straight out
    s.input.thrust = 1
    s.input.boost = true
    let furthest = 0
    // Full boost outward for 4 s: never past the hard limit.
    for (let i = 0; i < 4 * 60; i++) {
      stepFlight(s, 1 / 60, none, false)
      furthest = Math.max(furthest, Math.hypot(s.x, s.z))
    }
    expect(furthest).toBeLessThanOrEqual(LAYOUT.edgeHard + 1e-6)
    expect(furthest).toBeGreaterThan(LAYOUT.edge)
    // Let go just past the edge: the ship turns home by itself.
    const c = createFlight(0, -(LAYOUT.edge - 1))
    c.input.thrust = 1
    while (Math.hypot(c.x, c.z) < LAYOUT.edge + LAYOUT.edgeSoft / 2)
      stepFlight(c, 1 / 60, none, false)
    c.input.thrust = 0
    run(c, 3)
    const d = direction(c.heading)
    expect(c.x * d.x + c.z * d.z).toBeLessThan(0) // heading back inward
  })

  test('the ship never ends inside a body', () => {
    const sun: Body = { x: 0, z: 0, radius: LAYOUT.sun.radius }
    const s = createFlight(0, 8)
    s.input.thrust = 1
    run(s, 3, 1 / 60, [sun])
    expect(Math.hypot(s.x, s.z)).toBeGreaterThanOrEqual(sun.radius + LAYOUT.bodyPad - 1e-6)
  })

  test('a huge step moves no further than one flight.maxStep at full speed', () => {
    const s = createFlight(0, 0)
    s.speed = F.boostMax
    stepFlight(s, 10, none, false)
    expect(Math.hypot(s.x, s.z)).toBeLessThanOrEqual(F.boostMax * F.maxStep + 1e-6)
  })
})

describe('edges around another middle (feature 011)', () => {
  const around = { edge: 22, edgeSoft: 5, edgeHard: 27, x: 80, z: -60 }
  const far = (s: { x: number; z: number }) => Math.hypot(s.x - around.x, s.z - around.z)

  test('the ship is turned back toward that middle, and never past the hard edge', () => {
    for (let i = 0; i < 12; i++) {
      const s = createFlight(around.x, around.z, (i / 12) * Math.PI * 2)
      s.input.thrust = 1
      s.input.boost = i % 2 === 0
      let most = 0
      for (let t = 0; t < 12; t += 1 / 60) {
        stepFlight(s, 1 / 60, none, false, around)
        most = Math.max(most, far(s))
      }
      expect(most).toBeGreaterThan(around.edge)
      expect(most).toBeLessThanOrEqual(around.edgeHard + 1e-9)
    }
  })

  test('it moves as it does around the sun, only elsewhere', () => {
    const { edge, edgeSoft, edgeHard } = around
    const here = createFlight(20, 5, 1)
    const there = createFlight(20 + around.x, 5 + around.z, 1)
    here.input.thrust = there.input.thrust = 1
    for (let i = 0; i < 300; i++) {
      stepFlight(here, 1 / 60, none, false, { edge, edgeSoft, edgeHard })
      stepFlight(there, 1 / 60, none, false, around)
    }
    expect(there.x - around.x).toBeCloseTo(here.x, 6)
    expect(there.z - around.z).toBeCloseTo(here.z, 6)
    expect(there.heading).toBeCloseTo(here.heading, 6)
  })
})
