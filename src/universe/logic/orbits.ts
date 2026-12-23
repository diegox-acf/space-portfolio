import { motion } from '../../../tokens/generated/tokens.ts'

// Where a destination is on its orbit at a time (data-model.md › Orbits, D-078). Every visit starts
// from the same layout: the place depends only on seconds since the System mounted.

export interface Orbiting {
  orbit: number
  angle0: number
  orbits: boolean
  period?: number
}

const TAU = Math.PI * 2

/** Radians per second: the innermost slot takes `orbits.innerPeriod`, further out is slower. */
export function angularSpeed(orbit: number, period?: number): number {
  if (period) return TAU / period
  return TAU / (motion.orbits.innerPeriod * Math.pow(orbit / motion.orbits.innerRadius, 1.5))
}

/** The angle at time `t` (seconds); reduced motion slows the orbits but never stops them. */
export function angleAt(d: Orbiting, t: number, reduced: boolean): number {
  if (!d.orbits) return d.angle0
  return d.angle0 + angularSpeed(d.orbit, d.period) * t * (reduced ? motion.orbits.reduced : 1)
}

/** Writes the place on the plane into `out` and returns it. */
export function placeAt<T extends { x: number; z: number }>(
  d: Orbiting,
  t: number,
  reduced: boolean,
  out: T,
): T {
  const a = angleAt(d, t, reduced)
  out.x = Math.cos(a) * d.orbit
  out.z = Math.sin(a) * d.orbit
  return out
}
