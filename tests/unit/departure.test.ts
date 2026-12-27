import { describe, expect, test } from 'vitest'
import { motion } from '../../tokens/generated/tokens.ts'
import { BESIDE, WAY_OUT, startIn } from '../../src/universe/logic/area.ts'
import { planAutopilot, stepAutopilot, type Pose } from '../../src/universe/logic/autopilot.ts'
import {
  createDeparture,
  departurePose,
  stepDeparture,
} from '../../src/universe/logic/departure.ts'
import { createFlight, wrap } from '../../src/universe/logic/flight.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// Feature 006, research R2 and R4; FR-004, FR-018, SC-006.
const RING = LAYOUT.void.ring
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const camera = { px: 0, py: 9, pz: 14, lx: 0, ly: 0, lz: 0 }

/** Plays one; returns its length in ms and the nearest it came to the centre. */
function play(flight: ReturnType<typeof createFlight>, area: 'system' | 'void', bodies = []) {
  const run = createDeparture(flight, area, camera)
  let ms = 0
  let nearest = Infinity
  let done = false
  while (!done && ms < 5000) {
    done = stepDeparture(run, flight, 1 / 60, ease, bodies)
    nearest = Math.min(nearest, Math.hypot(flight.x, flight.z))
    ms += 1000 / 60
  }
  return { ms, nearest, run }
}

describe('turning toward the way out', () => {
  test('0.9 s from any heading, and it ends facing the way out, at rest', () => {
    for (let heading = -3; heading <= 3; heading += 0.5)
      for (const area of ['system', 'void'] as const) {
        const flight = createFlight(30, 20, heading)
        flight.speed = 24
        const { ms } = play(flight, area)
        expect(Math.abs(ms - motion.duration.depart)).toBeLessThanOrEqual(34)
        expect(Math.abs(wrap(flight.heading - WAY_OUT[area]))).toBeLessThan(1e-6)
        expect(flight.speed).toBe(0)
      }
  })

  test('beside the hole it never enters the pull, whatever the speed', () => {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const x = Math.cos(a) * (RING + 0.5)
      const z = Math.sin(a) * (RING + 0.5)
      // Straight at the hole, at full boost.
      const flight = createFlight(x, z, Math.atan2(x, z))
      flight.speed = 24
      expect(play(flight, 'void').nearest).toBeGreaterThanOrEqual(RING - 1e-6)
    }
  })

  test('from inside the pull it is carried straight out', () => {
    const flight = createFlight(0, 9, 0)
    flight.speed = 10
    play(flight, 'void')
    expect(Math.hypot(flight.x, flight.z)).toBeGreaterThan(RING)
  })

  test('it keeps off the planets', () => {
    const flight = createFlight(10, 0, WAY_OUT.system)
    flight.speed = 24
    const run = createDeparture(flight, 'system', camera)
    const planet = { x: 10, z: 4, radius: 2 }
    for (let i = 0; i < 60; i++) {
      stepDeparture(run, flight, 1 / 60, ease, [planet])
      expect(Math.hypot(flight.x - planet.x, flight.z - planet.z)).toBeGreaterThan(2.8)
    }
  })

  test('the camera goes from where it was to low behind the ship', () => {
    const flight = createFlight(30, 20, 0.4)
    const run = createDeparture(flight, 'system', camera)
    const pose = { ...camera }
    expect(departurePose(run, flight, ease, pose)).toEqual(camera)
    while (!stepDeparture(run, flight, 1 / 60, ease, []));
    departurePose(run, flight, ease, pose)
    expect(pose.py).toBeCloseTo(3.4, 6)
    const back = { x: pose.px - flight.x, z: pose.pz - flight.z }
    const ahead = { x: pose.lx - flight.x, z: pose.lz - flight.z }
    expect(Math.hypot(ahead.x, ahead.z)).toBeCloseTo(20, 6)
    expect(back.x * ahead.x + back.z * ahead.z).toBeLessThan(0)
  })
})

describe('the autopilot never enters the danger zone (SC-006)', () => {
  test('100 flights to the black hole, from every direction and distance', () => {
    const pose: Pose = { x: 0, z: 0, heading: 0 }
    for (let i = 0; i < 100; i++) {
      const a = i * 2.39996
      const out = RING + ((i * 7) % 46)
      const from = { x: Math.cos(a) * out, z: Math.sin(a) * out }
      const run = planAutopilot(from, BESIDE, BESIDE.id)
      let nearest = Infinity
      while (!stepAutopilot(run, 1 / 60, ease, BESIDE, pose))
        nearest = Math.min(nearest, Math.hypot(pose.x, pose.z))
      expect(nearest).toBeGreaterThanOrEqual(RING - 1e-6)
      expect(Math.hypot(pose.x, pose.z)).toBeCloseTo(29.2, 4)
    }
  })

  test('the usual trip takes under 8 s from the pick to the card (SC-001)', () => {
    const { duration, landing } = motion
    const run = planAutopilot(startIn('void', []), BESIDE, BESIDE.id)
    const swoop = duration.land * landing.cardAt
    const total = duration.depart + duration.trip - duration.warpFlash + run.duration * 1000 + swoop
    expect(total).toBeLessThan(6500)
    // Skipped: no streaks.
    expect(duration.depart + run.duration * 1000 + swoop).toBeLessThan(5000)
  })
})
