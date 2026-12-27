import { motion } from '../../../tokens/generated/tokens.ts'
import { ROCK_OUTLINE, ROCK_REACH, TRAIL_BANDS, TRAIL_EDGE } from '../materials/asteroid.ts'
import { LAYOUT } from '../system/layout.ts'

// The comet's trail (data-model.md › Comet, feature 007). Its path lies on the flight plane, so its
// direction is one turn around the vertical axis. Pure.

/** How long the trail is with the comet at (x, z): longer near the sun. */
export function trailLength(x: number, z: number): number {
  const { longest, shortest, grows, share } = LAYOUT.comet.trail
  return Math.min(longest, Math.max(shortest, grows / Math.hypot(x, z))) * share
}

const { rock } = LAYOUT.comet
const { stretch, bulge } = motion.comet

/** How far the comet reaches from its middle: the rock with its bumps and outline, as it tumbles. */
export const ROCK_AROUND = rock * (ROCK_REACH + ROCK_OUTLINE)
/** Half as wide as the trail gets at its root, and how far its ink edge runs past its end. */
export const TRAIL_AROUND = rock * (TRAIL_BANDS[0].half * (1 + bulge.amount) + TRAIL_EDGE)
export const TIP_EDGE = rock * TRAIL_EDGE * 3

/** The farthest its end gets from the rock's middle, stretched and with its ink edge. */
export const trailReach = (x: number, z: number): number =>
  trailLength(x, z) * (1 + stretch.amount) + TIP_EDGE

/** The turn around the vertical axis that points +X straight away from the sun. */
export const trailTurn = (x: number, z: number): number => Math.atan2(-z, x)
