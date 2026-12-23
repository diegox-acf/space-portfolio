import { motion } from '../../../tokens/generated/tokens.ts'

// Which destination's land prompt shows (FR-027): the nearest whose surface is close enough, with
// the last autopilot target winning while the ship is still in its range (the study's rule).

const A = motion.autopilot

export type Placed = { id: string; x: number; z: number; size: number }

/** In range when the ship is closer than this to the destination's centre. */
export function rangeDistance(size: number): number {
  return size + size * A.rangeScale + A.rangePad
}

export function nearestInRange(
  ship: { x: number; z: number },
  placed: readonly Placed[],
  last: string | null,
): string | null {
  if (last) {
    let target: Placed | undefined
    for (const d of placed) if (d.id === last) target = d
    if (target && Math.hypot(ship.x - target.x, ship.z - target.z) < rangeDistance(target.size))
      return last
  }
  let best: string | null = null
  let bestGap = Infinity
  for (const d of placed) {
    const dist = Math.hypot(ship.x - d.x, ship.z - d.z)
    if (dist >= rangeDistance(d.size)) continue
    const gap = dist - d.size
    if (gap < bestGap) {
      bestGap = gap
      best = d.id
    }
  }
  return best
}

export type RangeChange = { entered: string } | { left: string } | null

/** Reports each change of the destination in range once, starting from `initial`. */
export function createRangeTracker(initial: string | null = null) {
  let current: string | null = initial
  return (
    ship: { x: number; z: number },
    placed: readonly Placed[],
    last: string | null,
  ): RangeChange => {
    const next = nearestInRange(ship, placed, last)
    if (next === current) return null
    const before = current
    current = next
    if (next) return { entered: next }
    return before ? { left: before } : null
  }
}
