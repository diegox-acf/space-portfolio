import { describe, expect, test } from 'vitest'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  createCameraRig,
  nextView,
  snapCamera,
  stepCamera,
  wantedPose,
} from '../../src/universe/logic/cameras.ts'

// data-model.md › Flight state `camera`; contracts/controls.md › Camera views; D-073.
const C = motion.cameras
const ship = (heading = 0, speed = 0) => ({ x: 5, z: -3, heading, speed })
const out = () => ({ px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 })

describe('nextView', () => {
  test('top → chase → high → top', () => {
    expect(nextView('top')).toBe('chase')
    expect(nextView('chase')).toBe('high')
    expect(nextView('high')).toBe('top')
  })
})

describe('wantedPose', () => {
  test('top-down sits above and to the south of the ship, north up, whatever the heading', () => {
    const a = wantedPose('top', ship(0), 0, 0, out())
    const b = wantedPose('top', ship(2), 2, 0, out())
    expect(a).toEqual(b)
    expect(a.py).toBe(C.top.height)
    expect(a.px).toBe(5)
    expect(a.pz).toBeCloseTo(-3 + C.top.height * C.top.back, 6)
    expect([a.lx, a.lz]).toEqual([5, -3])
  })

  test('top-down rises with speed', () => {
    const slow = wantedPose('top', ship(), 0, 0, out())
    const fast = wantedPose(
      'top',
      ship(0, motion.flight.boostMax),
      0,
      motion.flight.boostMax,
      out(),
    )
    expect(fast.py).toBeCloseTo(C.top.height + C.top.rise, 6)
    expect(fast.py).toBeGreaterThan(slow.py)
  })

  test('the chase views sit behind the ship and turn with it', () => {
    for (const view of ['chase', 'high'] as const) {
      const p = wantedPose(view, ship(0), 0, 0, out())
      // heading 0 faces −z, so behind is +z
      expect(p.pz).toBeGreaterThan(-3)
      const q = wantedPose(view, ship(Math.PI / 2), Math.PI / 2, 0, out())
      // heading π/2 faces −x, so behind is +x
      expect(q.px).toBeGreaterThan(5)
    }
  })

  test('the high chase sits higher and further back than the chase', () => {
    const chase = wantedPose('chase', ship(), 0, 0, out())
    const high = wantedPose('high', ship(), 0, 0, out())
    expect(high.py).toBeGreaterThan(chase.py)
    expect(high.pz).toBeGreaterThan(chase.pz)
  })

  test('the chase views pull back with speed', () => {
    const slow = wantedPose('chase', ship(), 0, 0, out())
    const fast = wantedPose('chase', ship(), 0, motion.flight.boostMax, out())
    expect(fast.pz).toBeGreaterThan(slow.pz)
  })
})

describe('stepCamera', () => {
  test('snapCamera puts the rig on the wanted pose at once', () => {
    const rig = createCameraRig()
    snapCamera(rig, 'high', ship())
    const want = wantedPose('high', ship(), 0, 0, out())
    expect([rig.px, rig.py, rig.pz]).toEqual([want.px, want.py, want.pz])
    expect(rig.fov).toBe(C.fov)
  })

  test('the field of view widens with speed, but not under reduced motion', () => {
    const fast = ship(0, motion.flight.boostMax)
    const a = createCameraRig()
    const b = createCameraRig()
    for (let i = 0; i < 600; i++) {
      stepCamera(a, 'chase', fast, 1 / 60, false)
      stepCamera(b, 'chase', fast, 1 / 60, true)
    }
    expect(a.fov).toBeCloseTo(C.fov + C.fovWiden, 1)
    expect(b.fov).toBeCloseTo(C.fov, 6)
  })

  test('the follow converges the same at 30 and 60 fps', () => {
    const a = createCameraRig()
    const b = createCameraRig()
    snapCamera(a, 'top', ship())
    snapCamera(b, 'top', ship())
    const moved = { ...ship(), x: 25 }
    for (let i = 0; i < 30; i++) stepCamera(a, 'top', moved, 1 / 30, false)
    for (let i = 0; i < 60; i++) stepCamera(b, 'top', moved, 1 / 60, false)
    expect(Math.abs(a.px - b.px)).toBeLessThan(0.05)
  })
})
