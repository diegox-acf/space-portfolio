import { arrivalDistance } from './autopilot.ts'

// Which destination's land prompt shows (FR-017, research R5): the closest relative to its own
// reach, measured across the flight plane, with the last autopilot target winning while the ship is
// still beside it.

/** A place in the System and where it is now. */
export interface Placed {
  id: string
  x: number
  y: number
  z: number
  radius: number
  reach: number
  landable: boolean
  /** Steps aside while the ship is nearer than this to its centre (the satellites, for Earth). */
  inside: number
}

type Ship = { x: number; z: number }

const surfaceGap = (ship: Ship, d: Placed) => Math.hypot(ship.x - d.x, ship.z - d.z) - d.radius

/** After a flight, the destination stays in range at least as far out as the autopilot stops. */
export const keepsRange = (ship: Ship, d: Placed) =>
  surfaceGap(ship, d) < Math.max(d.reach, arrivalDistance(d.radius) - d.radius + 0.4)

/** Stack gives way to Contact inside the satellites' orbits (FR-017): both share Earth's centre. */
export const stepsAside = (ship: Ship, d: Placed) =>
  d.inside > 0 && Math.hypot(d.x - ship.x, d.z - ship.z) < d.inside

/**
 * The destination in range: the closest relative to its own reach (FR-017). Where the autopilot
 * brought the ship wins outright while it rests there; once the visitor steers, it only fills in
 * when nothing else is close, so a nudge doesn't drop the prompt.
 */
export function nearestInRange(
  ship: Ship,
  placed: readonly Placed[],
  last: string | null,
  resting = false,
): string | null {
  let kept: string | null = null
  let best: string | null = null
  let bestShare = 1
  for (const d of placed) {
    if (!d.landable) continue
    if (stepsAside(ship, d)) continue
    if (d.id === last && keepsRange(ship, d)) {
      if (resting) return last
      kept = last
    }
    const share = surfaceGap(ship, d) / d.reach
    if (share < bestShare) {
      bestShare = share
      best = d.id
    }
  }
  return best ?? kept
}

export type RangeChange = { entered: string } | { left: string } | null

/** Reports each change of the destination in range once, starting from `initial`. */
export function createRangeTracker(initial: string | null = null) {
  let current: string | null = initial
  return (
    ship: Ship,
    placed: readonly Placed[],
    last: string | null,
    resting = false,
  ): RangeChange => {
    const next = nearestInRange(ship, placed, last, resting)
    if (next === current) return null
    const before = current
    current = next
    if (next) return { entered: next }
    return before ? { left: before } : null
  }
}
