// The pull speed-up (data-model.md › Name loop `timeScale`; FR-012): the loop runs faster while
// the pointer is near the black hole, up to the `pull` token at its centre.
import { motion } from '../../../tokens/generated/tokens.ts'
import type { LayoutName } from '../observatory/layout.ts'

const { maxScale, zone } = motion.pull

/** The pointer's distance to the black hole, as a share of the stage width. */
export function pullDistance(x: number, y: number, holeX: number, holeY: number, width: number) {
  return Math.hypot(x - holeX, y - holeY) / Math.max(1, width)
}

/** The loop's time scale for a distance: 1 outside the zone, rising to the maximum at the hole. */
export function pullScale(distance: number, layout: LayoutName): number {
  const size = zone[layout]
  if (distance >= size) return 1
  return 1 + (maxScale - 1) * (1 - distance / size)
}
