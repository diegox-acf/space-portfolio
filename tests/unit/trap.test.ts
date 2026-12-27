import { describe, expect, test } from 'vitest'
import { BESIDE, EDGES } from '../../src/universe/logic/area.ts'
import { planAutopilot, stepAutopilot } from '../../src/universe/logic/autopilot.ts'
import { createDeparture, stepDeparture } from '../../src/universe/logic/departure.ts'
import { createFlight, stepFlight, type FlightState } from '../../src/universe/logic/flight.ts'
import { enters, longer, pull, stepFall, stretch, thinner } from '../../src/universe/logic/trap.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// Feature 006, data-model.md › Trap; FR-016 to FR-020, SC-007.
const { ring, caught, hole, radius, reach } = LAYOUT.void
const out = (s: { x: number; z: number }) => Math.hypot(s.x, s.z)
const linear = (t: number) => t
/** A ship at `at` from the hole, facing it but for `aside` radians, at `speed`. */
function ship(at: number, aside = 0, speed = 0, round = 0.7): FlightState {
  const x = Math.cos(round) * at
  const z = Math.sin(round) * at
  const s = createFlight(x, z, Math.atan2(x, z) + aside)
  s.speed = speed
  return s
}
const fly = (s: FlightState, dt = 1 / 60) => stepFlight(s, dt, [], false, EDGES.void)

describe('the pull', () => {
  test('nothing from the ring on; from there it grows all the way in', () => {
    expect(pull(ring)).toBe(0)
    expect(pull(60)).toBe(0)
    let last = 0
    for (let r = ring - 0.01; r > hole; r -= 0.5) {
      expect(pull(r)).toBeGreaterThan(last)
      last = pull(r)
    }
    expect(pull(ring - 0.01)).toBeCloseTo(motion.trap.pull, 1)
    expect(pull(hole)).toBeCloseTo(motion.trap.pull + motion.trap.grow)
  })

  test('the ship gets long and thin only near the end', () => {
    expect(stretch(ring)).toBe(0)
    expect(stretch(12)).toBe(0)
    expect(stretch(hole)).toBe(1)
    expect([longer(0), thinner(0)]).toEqual([1, 1])
    expect(longer(1)).toBeCloseTo(3.6)
    expect(thinner(1)).toBeCloseTo(0.4)
  })
})

describe('the way in', () => {
  test('the land prompt comes before the pull', () => {
    expect(radius + reach).toBeGreaterThan(ring + 5)
  })

  test('driven in, it falls; coasting or braking, it stops at the ring', () => {
    for (const [thrust, speed, falls] of [
      [1, 13, true],
      [0, 13, false],
      [-1, 13, false],
      // Backwards with the engine is on purpose.
      [-1, -3, true],
      [0, -2, false],
    ] as const) {
      const s = ship(ring - 0.3, speed < 0 ? Math.PI : 0, speed)
      s.input.thrust = thrust
      expect(enters(s), `${thrust} ${speed}`).toBe(falls)
      if (falls) continue
      expect(out(s)).toBeCloseTo(ring, 1)
      expect(out(s)).toBeGreaterThan(ring)
      expect(s.speed).toBe(0)
      // And there it stays.
      s.input.thrust = 0
      for (let i = 0; i < 600; i++) {
        fly(s)
        expect(enters(s)).toBe(false)
      }
      expect(out(s)).toBeCloseTo(ring, 1)
    }
  })

  test('outside the ring nothing happens', () => {
    const s = ship(ring + 1, 0, 5)
    s.input.thrust = 1
    const before = { ...s }
    expect(enters(s)).toBe(false)
    expect(s).toEqual(before)
  })
})

describe('the fall', () => {
  const speeds = [0, 3, motion.flight.max, motion.flight.boostMax, motion.flight.reverse]
  const angles = [0, 0.5, -0.5, 1.2, -1.2, 1.55, Math.PI]
  /** Falls until caught; returns the seconds it took. */
  function fall(s: FlightState, dt: number): number {
    let time = 0
    let last = out(s)
    while (!stepFall(s, dt, false)) {
      time += dt
      expect(out(s)).toBeLessThanOrEqual(last + 1e-9)
      last = out(s)
      if (time > 8) throw new Error(`still falling at ${last}`)
    }
    return time + dt
  }

  test('3 to 5 seconds, at every speed, angle and frame rate; steering and boost change nothing', () => {
    for (const fps of [120, 60, 30, 12])
      for (const speed of speeds)
        for (const aside of angles) {
          const free = ship(ring - 0.1, aside, speed)
          const steered = ship(ring - 0.1, aside, speed)
          Object.assign(steered.input, { thrust: 1, turn: 1, boost: true })
          const time = fall(free, 1 / fps)
          expect(time, `${fps} ${speed} ${aside}`).toBeGreaterThanOrEqual(3)
          expect(time, `${fps} ${speed} ${aside}`).toBeLessThanOrEqual(5)
          expect(fall(steered, 1 / fps)).toBe(time)
          expect([steered.x, steered.z, steered.heading]).toEqual([free.x, free.z, free.heading])
        }
  })

  test('nose first at the end; no lean under reduced motion', () => {
    const s = ship(ring - 0.1, 1.2, 13)
    s.bank = 0.4
    stepFall(s, 1 / 60, true)
    expect(s.bank).toBe(0)
    fall(s, 1 / 60)
    expect(out(s)).toBeLessThan(caught)
    const facing = Math.atan2(s.x, s.z)
    expect(Math.abs(Math.sin(s.heading - facing))).toBeLessThan(0.35)
    expect(Math.cos(s.heading - facing)).toBeGreaterThan(0)
  })
})

describe('the autopilot', () => {
  test('gets it out from any depth: to the hole’s own orbit, and away', () => {
    for (const at of [caught + 0.05, 8, 15, ring - 0.1])
      for (let round = 0; round < Math.PI * 2; round += 0.5) {
        const s = ship(at, 0, 2, round)
        const pose = { x: s.x, z: s.z, heading: 0 }
        const run = planAutopilot(s, BESIDE, BESIDE.id)
        let last = at
        for (let i = 0, done = false; !done && i < 2000; i++) {
          done = stepAutopilot(run, 1 / 60, linear, BESIDE, pose)
          expect(out(pose)).toBeGreaterThanOrEqual(last - 0.02)
          last = out(pose)
        }
        expect(last).toBeGreaterThan(ring + 2)
        const away = createDeparture(s, 'void', { px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 })
        for (let i = 0; i < 2000 && !stepDeparture(away, s, 1 / 60, linear, []); i++)
          expect(out(s)).toBeGreaterThan(at - 0.6)
        expect(out(s)).toBeGreaterThan(ring)
      }
  })

  test('100 of its flights, from everywhere around: none comes near the pull', () => {
    for (let i = 0; i < 100; i++) {
      const s = ship(ring + 1 + ((i * 7) % 53), 0, 0, i * 2.4)
      const pose = { x: s.x, z: s.z, heading: 0 }
      const run = planAutopilot(s, BESIDE, BESIDE.id)
      while (!stepAutopilot(run, 1 / 60, linear, BESIDE, pose))
        expect(out(pose)).toBeGreaterThan(ring)
      expect(out(pose)).toBeGreaterThan(ring)
      expect(out(pose)).toBeLessThan(radius + reach)
    }
  })
})
