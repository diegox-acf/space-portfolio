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

  test('durations stay between autopilot.min and autopilot.max', () => {
    const near = planAutopilot({ x: 0, z: 9.5 }, { x: 0, z: 14, size: 1 }, '/a')
    const far = planAutopilot({ x: 0, z: 9.5 }, { x: 0, z: -80, size: 2 }, '/b')
    expect(near.duration).toBe(A.min)
    expect(far.duration).toBe(A.max)
    const mid = planAutopilot({ x: 0, z: 0 }, { x: 50, z: 0, size: 1 }, '/c')
    const len = 50 - arrivalDistance(1)
    expect(mid.duration).toBeCloseTo(Math.min(A.max, Math.max(A.min, len / A.speed)), 1)
  })

  test('the path never passes through the sun', () => {
    const auto = planAutopilot({ x: 0, z: 9.5 }, { x: 0, z: -15.5, size: 1.35 }, '/p')
    let closest = Infinity
    const out = pose()
    for (let i = 0; i <= 100; i++) {
      autopilotPose(auto, i / 100, out)
      closest = Math.min(closest, Math.hypot(out.x, out.z))
    }
    expect(closest).toBeGreaterThan(LAYOUT.sun.radius + LAYOUT.bodyPad)
  })

  test('a path that misses the sun bows out a little, not straight', () => {
    const auto = planAutopilot({ x: 20, z: 0 }, { x: 20, z: -30, size: 1 }, '/p')
    const out = pose()
    autopilotPose(auto, 0.5, out)
    expect(Math.abs(out.x - 20)).toBeGreaterThan(0.5)
  })
})

describe('stepAutopilot', () => {
  test('ends at the arrival distance from where the target is now, facing it', () => {
    const target = { x: 0, z: -20, size: 1 }
    const auto = planAutopilot({ x: 0, z: 9.5 }, target, '/p')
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
    const target = { x: 0, z: -20, size: 1 }
    const a = planAutopilot({ x: 0, z: 9.5 }, target, '/p')
    const b = planAutopilot({ x: 0, z: 9.5 }, target, '/p')
    const pa = pose()
    const pb = pose()
    stepAutopilot(a, a.duration / 2, linear, target, pa)
    stepAutopilot(b, b.duration / 2, (t) => t * t, target, pb)
    expect(Math.hypot(pa.x - pb.x, pa.z - pb.z)).toBeGreaterThan(1)
  })
})
