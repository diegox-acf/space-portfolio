import { motion } from '../../../tokens/generated/tokens.ts'

// Where the reticle is and how big (data-model.md › Pointing: `Pointing.reticle`; FR-012, FR-016).

const P = motion.pointing
/** How far toward the hole the reticle leaves the pointer, as a share of the way at full pull. */
const LEAD = 0.25

export interface Reticle {
  x: number
  y: number
  /** Its diameter in pixels. */
  size: number
  /** 1 is round; more is longer along `angle` (radians). */
  stretch: number
  angle: number
}

/** Locked onto a place: a little bigger than its disc, and never tiny. */
export function reticleOn(spot: { x: number; y: number; radius: number }, out: Reticle): Reticle {
  out.x = spot.x
  out.y = spot.y
  out.size = Math.max(P.reticleMin, spot.radius * 2 + P.reticlePad)
  out.stretch = 1
  out.angle = 0
  return out
}

/** Free, near the black hole: pulled and stretched toward it. False when the hole is too far. */
export function reticleToward(
  pointer: { x: number; y: number },
  hole: { x: number; y: number },
  reduced: boolean,
  out: Reticle,
): boolean {
  const dx = hole.x - pointer.x
  const dy = hole.y - pointer.y
  const pull = 1 - Math.hypot(dx, dy) / P.stretchWithin
  if (pull <= 0) return false
  const lead = reduced ? 0 : pull * LEAD
  out.x = pointer.x + dx * lead
  out.y = pointer.y + dy * lead
  out.size = P.reticleMin
  out.stretch = reduced ? 1 : 1 + pull * P.stretch
  out.angle = Math.atan2(dy, dx)
  return true
}
