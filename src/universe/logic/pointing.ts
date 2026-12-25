import { motion } from '../../../tokens/generated/tokens.ts'

// Which destination a point on the screen is on (FR-013, research R5; data-model.md › Pointing).

const P = motion.pointing

/** A destination in front of the camera, in screen pixels. */
export interface ScreenSpot {
  id: string
  x: number
  y: number
  radius: number
  /** For a ring: the radius of the body inside it, which owns the middle. */
  inner: number
  /** How far away it is. */
  depth: number
}

/** Behind a nearer body, all of it: nothing of it to point at. A ring hides nothing. */
const covered = (s: ScreenSpot, spots: readonly ScreenSpot[]) =>
  spots.some(
    (o) =>
      o.inner === 0 && o.depth < s.depth && Math.hypot(o.x - s.x, o.y - s.y) + s.radius <= o.radius,
  )

/** The spot nearest the point relative to its own size, so small things in front stay reachable. */
export function pickSpot(
  spots: readonly ScreenSpot[],
  x: number,
  y: number,
  minReach: number = P.minReach,
): string | null {
  let found: string | null = null
  let best = 1
  for (const s of spots) {
    const gap = Math.hypot(s.x - x, s.y - y)
    if (s.inner > 0 && gap < s.inner + P.innerPad) continue
    const share = gap / Math.max(minReach, s.radius + P.pad)
    if ((share < best || (share === best && !found)) && !covered(s, spots)) {
      found = s.id
      best = share
    }
  }
  return found
}
