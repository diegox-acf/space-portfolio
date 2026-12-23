import { motion } from '../../../tokens/generated/tokens.ts'
import { wrap } from './flight.ts'

// Steering toward a point, and telling a tap from a hold (D-074, D-077; data-model.md › Press).

const S = motion.steer
const T = motion.touch

/** Thrust and turn that fly the ship toward a point on the plane. */
export function steerToward(
  ship: { x: number; z: number; heading: number },
  target: { x: number; z: number },
  out: { thrust: number; turn: number } = { thrust: 0, turn: 0 },
): { thrust: number; turn: number } {
  const dx = target.x - ship.x
  const dz = target.z - ship.z
  const diff = wrap(Math.atan2(-dx, -dz) - ship.heading)
  out.turn = Math.max(-1, Math.min(1, diff * S.gain))
  out.thrust = Math.hypot(dx, dz) > S.near ? (Math.abs(diff) < S.aim ? 1 : S.wide) : S.back
  return out
}

/** A press shorter than `touch.tapMs` that moved less than `touch.moveP` is a tap. */
export function classifyPress(ms: number, movedPx: number): 'tap' | 'hold' {
  return ms < T.tapMs && movedPx < T.moveP ? 'tap' : 'hold'
}

/** A finger steers at once; a mouse only after `touch.tapMs`, so a click never jerks the ship. */
export function steersYet(pointer: 'touch' | 'mouse' | 'pen', heldMs: number): boolean {
  return pointer !== 'mouse' || heldMs >= T.tapMs
}

/** A destination's hit radius on screen, never under `touch.hitPx`. */
export function hitRadius(projectedPx: number): number {
  return Math.max(T.hitPx, projectedPx)
}
