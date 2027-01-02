import { describe, expect, test } from 'vitest'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  arrivalDistance,
  autopilotPose,
  planAutopilot,
  stepAutopilot,
} from '../../src/universe/logic/autopilot.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// data-model.md › Flight state `auto`; research R6.
const A = motion.autopilot
const linear = (t: number) => t
const pose = () => ({ x: 0, z: 0, heading: 0 })

describe('planAutopilot', () => {
  test('the arrival distance is size × arriveScale + arrivePad', () => {
    expect(arrivalDistance(2)).toBeCloseTo(2 * A.arriveScale + A.arrivePad, 6)
  })

  test('only the way to or from Planet 404 takes more than autopilot.max (D-159)', () => {
    const target = { x: 220, z: 0, radius: 1.5 }
    expect(planAutopilot({ x: 40, z: 0 }, target, 'a').duration).toBe(A.max)
    const long = planAutopilot({ x: -40, z: 0 }, target, 'a').duration
    expect(long).toBeGreaterThan(4)
    expect(long).toBeLessThan(5)
    // Right across the system, edge to edge.
    const across = planAutopilot({ x: -96, z: 0 }, { x: 95, z: 0, radius: 0.2 }, 'a').duration
    expect(across).toBe(A.max)
  })

  test('durations stay between autopilot.min and autopilot.max', () => {
    const near = planAutopilot({ x: 0, z: 19.5 }, { x: 0, z: 24, radius: 1 }, '/a')
    const far = planAutopilot({ x: 0, z: 19.5 }, { x: 0, z: -80, radius: 2 }, '/b')
    expect(near.duration).toBe(A.min)
    expect(far.duration).toBe(A.max)
    const mid = planAutopilot({ x: 0, z: 0 }, { x: 50, z: 0, radius: 1 }, '/c')
    const len = 50 - arrivalDistance(1)
    expect(mid.duration).toBeCloseTo(Math.min(A.max, Math.max(A.min, len / A.speed)), 1)
  })

  test('the path never passes through the sun', () => {
    const auto = planAutopilot({ x: 0, z: 19.5 }, { x: 0, z: -15.5, radius: 1.35 }, '/p')
    let closest = Infinity
    const out = pose()
    for (let i = 0; i <= 100; i++) {
      autopilotPose(auto, i / 100, out)
      closest = Math.min(closest, Math.hypot(out.x, out.z))
    }
    expect(closest).toBeGreaterThan(LAYOUT.sun.radius + LAYOUT.bodyPad)
  })

  test('it clears the sun from every side, also between two inner planets', () => {
    const out = pose()
    for (let from = 0; from < 24; from++)
      for (let to = 0; to < 24; to++) {
        const a = (from / 24) * Math.PI * 2
        const b = (to / 24) * Math.PI * 2
        const auto = planAutopilot(
          { x: Math.cos(a) * 16, z: Math.sin(a) * 16 },
          { x: Math.cos(b) * 25, z: Math.sin(b) * 25, radius: 1 },
          '/p',
        )
        for (let i = 0; i <= 50; i++) {
          autopilotPose(auto, i / 50, out)
          expect(Math.hypot(out.x, out.z)).toBeGreaterThan(LAYOUT.sun.radius + LAYOUT.bodyPad)
        }
      }
  })

  test('something close to a planet is reached without flying through that planet', () => {
    const host = { x: 40, z: 0, radius: 1 }
    const out = pose()
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const target = { x: 40 + Math.cos(a) * 2.25, z: Math.sin(a) * 2.25, radius: 0.57 }
      const auto = planAutopilot({ x: 60, z: 0 }, target, '/moon', [host])
      for (let k = 0; k <= 50; k++) {
        autopilotPose(auto, k / 50, out)
        expect(Math.hypot(out.x - host.x, out.z - host.z)).toBeGreaterThan(host.radius + 0.4)
      }
      expect(Math.hypot(out.x - target.x, out.z - target.z)).toBeCloseTo(arrivalDistance(0.57), 5)
    }
  })

  test('a path that misses the sun bows out a little, not straight', () => {
    const auto = planAutopilot({ x: 20, z: 0 }, { x: 20, z: -30, radius: 1 }, '/p')
    const out = pose()
    autopilotPose(auto, 0.5, out)
    expect(Math.abs(out.x - 20)).toBeGreaterThan(0.5)
  })
})

describe('a spot in free space (feature 011: the way home)', () => {
  const linearEnd = (
    from: { x: number; z: number },
    avoid: { x: number; z: number; radius: number }[],
  ) => {
    const spot = { x: 20, z: 10, radius: 0, stop: 0 }
    const auto = planAutopilot(from, spot, 'home', avoid)
    let gap = Infinity
    const out = pose()
    for (let i = 0; i <= 200; i++) {
      autopilotPose(auto, i / 200, out)
      for (const body of avoid)
        gap = Math.min(gap, Math.hypot(out.x - body.x, out.z - body.z) - body.radius)
    }
    return { end: out, gap }
  }

  test('the ship ends on the spot itself, not beside it', () => {
    const { end } = linearEnd({ x: 158, z: 153 }, [])
    expect(end.x).toBeCloseTo(20, 6)
    expect(end.z).toBeCloseTo(10, 6)
  })

  test('the way bends around a body that stands in it', () => {
    const inTheWay = { x: 26, z: 16, radius: 1.5 }
    const { end, gap } = linearEnd({ x: 158, z: 153 }, [inTheWay])
    expect(gap).toBeGreaterThan(LAYOUT.bodyPad * 0.9)
    expect(Math.hypot(end.x - 20, end.z - 10)).toBeLessThan(1e-6)
  })
})

describe('a long way across the sun', () => {
  test('bent around it, also when it bows wide to stay off a body', () => {
    for (const z of [0, 15, -15]) {
      const spot = { x: -20, z: 4, radius: 0, stop: 0 }
      const auto = planAutopilot({ x: 200, z }, spot, 'home', [{ x: -18, z: 2, radius: 1.5 }])
      const out = pose()
      for (let i = 0; i <= 400; i++) {
        autopilotPose(auto, i / 400, out)
        expect(Math.hypot(out.x, out.z), `from ${z}`).toBeGreaterThan(LAYOUT.sun.radius)
      }
    }
  })
})

describe('stepAutopilot', () => {
  test('ends at the arrival distance from where the target is now, facing it', () => {
    const target = { x: 0, z: -20, radius: 1 }
    const auto = planAutopilot({ x: 0, z: 19.5 }, target, '/p')
    const out = pose()
    let done = false
    let frames = 0
    while (!done && frames < 1000) {
      target.x += 0.02 // the planet keeps moving on its orbit
      done = stepAutopilot(auto, 1 / 60, linear, target, out)
      frames++
    }
    expect(done).toBe(true)
    expect(frames).toBeLessThanOrEqual(Math.ceil(A.max * 60) + 1)
    expect(Math.hypot(out.x - target.x, out.z - target.z)).toBeCloseTo(arrivalDistance(1), 1)
    // facing the target: heading's direction points at it
    const dx = -Math.sin(out.heading)
    const dz = -Math.cos(out.heading)
    const tx = (target.x - out.x) / arrivalDistance(1)
    const tz = (target.z - out.z) / arrivalDistance(1)
    expect(dx * tx + dz * tz).toBeGreaterThan(0.7)
  })

  test('progress uses the given easing', () => {
    const target = { x: 0, z: -20, radius: 1 }
    const a = planAutopilot({ x: 0, z: 19.5 }, target, '/p')
    const b = planAutopilot({ x: 0, z: 19.5 }, target, '/p')
    const pa = pose()
    const pb = pose()
    stepAutopilot(a, a.duration / 2, linear, target, pa)
    stepAutopilot(b, b.duration / 2, (t) => t * t, target, pb)
    expect(Math.hypot(pa.x - pb.x, pa.z - pb.z)).toBeGreaterThan(1)
  })
})
