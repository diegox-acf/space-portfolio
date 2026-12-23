import { describe, expect, test } from 'vitest'
import { motion } from '../../tokens/generated/tokens.ts'
import { angleAt, angularSpeed, placeAt } from '../../src/universe/logic/orbits.ts'

// data-model.md › Orbits; D-078.
const planet = (orbit: number, angle0 = 0) => ({ orbit, angle0, orbits: true })

describe('orbits', () => {
  test('the innermost planet takes orbits.innerPeriod seconds per orbit', () => {
    const w = angularSpeed(motion.orbits.innerRadius)
    expect((2 * Math.PI) / w).toBeCloseTo(motion.orbits.innerPeriod, 6)
  })

  test('periods grow outward', () => {
    expect(angularSpeed(15.5)).toBeLessThan(angularSpeed(12))
    expect(angularSpeed(39.5)).toBeLessThan(angularSpeed(15.5))
  })

  test('the same time gives the same place on every visit', () => {
    const a = placeAt(planet(19, 0.7), 42, false, { x: 0, z: 0 })
    const b = placeAt(planet(19, 0.7), 42, false, { x: 0, z: 0 })
    expect(a).toEqual(b)
    expect(Math.hypot(a.x, a.z)).toBeCloseTo(19, 6)
  })

  test('at time 0 a destination is at its start angle', () => {
    const p = placeAt(planet(12, 1.2), 0, false, { x: 0, z: 0 })
    expect(p.x).toBeCloseTo(12 * Math.cos(1.2), 6)
    expect(p.z).toBeCloseTo(12 * Math.sin(1.2), 6)
  })

  test('reduced motion slows the orbits but never stops them', () => {
    const t = 30
    const full = angleAt(planet(12), t, false)
    const slow = angleAt(planet(12), t, true)
    expect(slow).toBeGreaterThan(0)
    expect(slow).toBeCloseTo(full * motion.orbits.reduced, 6)
  })

  test('things that do not orbit stay put', () => {
    const fixed = { orbit: 47, angle0: 2.75, orbits: false }
    expect(angleAt(fixed, 500, false)).toBe(2.75)
  })
})
