import { motion } from '../../../tokens/generated/tokens.ts'

// Where the pointed place's label and its leader line go (data-model.md › Pointing:
// `Pointing.label`; FR-012): above when it fits, else below, always inside the screen.

const P = motion.pointing
/** How far from the label's corner its line may touch it, and how far it reaches into the ring. */
const CORNER = 10
const INTO_RING = 2

export interface LabelPlace {
  /** The label's top left corner. */
  x: number
  y: number
  side: 'above' | 'below'
  /** The leader line: from the reticle to the label's edge. */
  fromX: number
  fromY: number
  toX: number
  toY: number
}

export const labelPlace = (): LabelPlace => ({
  x: 0,
  y: 0,
  side: 'above',
  fromX: 0,
  fromY: 0,
  toX: 0,
  toY: 0,
})

/** Between `low` and `high`; `low` wins when there is no room for both. */
const within = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high))

export function placeLabel(
  reticle: { x: number; y: number; size: number },
  label: { width: number; height: number },
  screen: { width: number; height: number },
  out: LabelPlace,
): LabelPlace {
  const { width, height } = label
  const half = reticle.size / 2
  const above = reticle.y - half - P.gap - height >= P.inset
  out.side = above ? 'above' : 'below'
  out.x = within(reticle.x - width / 2, P.inset, screen.width - width - P.inset)
  out.y = within(
    above ? reticle.y - half - P.gap - height : reticle.y + half + P.gap,
    P.inset,
    screen.height - height - P.inset,
  )
  out.fromX = reticle.x
  out.fromY = above ? reticle.y - half + INTO_RING : reticle.y + half - INTO_RING
  out.toX = within(reticle.x, out.x + CORNER, out.x + width - CORNER)
  out.toY = above ? out.y + height : out.y
  return out
}

/** A label on screen: the place it names, where it is and its size. */
export interface ShownLabel {
  id: string
  at: LabelPlace
  width: number
  height: number
}

/** On the printed label itself. */
export const onLabel = ({ at, width, height }: ShownLabel, x: number, y: number) =>
  x >= at.x && x <= at.x + width && y >= at.y && y <= at.y + height

/** Along its leader line, so the pointer can travel from the place to the label. */
export const onLeader = ({ at }: ShownLabel, x: number, y: number) =>
  y >= Math.min(at.fromY, at.toY) &&
  y <= Math.max(at.fromY, at.toY) &&
  x >= Math.min(at.fromX, at.toX) - P.minReach &&
  x <= Math.max(at.fromX, at.toX) + P.minReach
