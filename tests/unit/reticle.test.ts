import { describe, expect, test } from 'vitest'
import { reticleOn, reticleToward, type Reticle } from '../../src/universe/logic/reticle.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// data-model.md › Pointing: `Pointing.reticle` (FR-012, FR-016).
const P = motion.pointing
const out = (): Reticle => ({ x: 0, y: 0, size: 0, stretch: 0, angle: 0 })

describe('the reticle on a place', () => {
  test('is a little bigger than its disc, and round', () => {
    expect(reticleOn({ x: 40, y: 50, radius: 30 }, out())).toEqual({
      x: 40,
      y: 50,
      size: 60 + P.reticlePad,
      stretch: 1,
      angle: 0,
    })
  })
  test('is never smaller than its least size', () => {
    expect(reticleOn({ x: 0, y: 0, radius: 1 }, out()).size).toBe(P.reticleMin)
  })
})

describe('the reticle near the black hole', () => {
  const hole = { x: 0, y: 0 }
  test('nothing from too far away', () => {
    expect(reticleToward({ x: P.stretchWithin, y: 0 }, hole, false, out())).toBe(false)
  })
  test('stretches more the closer it is, toward the hole', () => {
    const far = out()
    const near = out()
    expect(reticleToward({ x: 150, y: 0 }, hole, false, far)).toBe(true)
    reticleToward({ x: 50, y: 0 }, hole, false, near)
    expect(near.stretch).toBeGreaterThan(far.stretch)
    expect(far.stretch).toBeGreaterThan(1)
    expect(near.stretch).toBeLessThanOrEqual(1 + P.stretch)
    expect(near.x).toBeLessThan(50)
    expect(Math.abs(near.angle)).toBeCloseTo(Math.PI)
  })
  test('stays round and on the pointer under reduced motion', () => {
    const r = out()
    expect(reticleToward({ x: 50, y: 20 }, hole, true, r)).toBe(true)
    expect(r).toMatchObject({ x: 50, y: 20, stretch: 1 })
  })
})
