// The retro rocket (V2, D-022) as flat shapes, for the pointer and for the warp's painter
// (data-model.md › Shapes). Its nose is at 0, 0 and it points right. Colours are palette names, so
// this file adds no value of its own (constitution III).
import type { PaletteColour } from '../../tokens/generated/tokens.ts'

export interface Shape {
  fill: PaletteColour
  /** A path, or a circle on the rocket's axis. */
  d: string | { x: number; r: number }
  /** The width of the ink edge around the pointer's rocket, in px. */
  edge: number
}

/** Everything but the flame, from back to front: fins, body, window. */
export const ROCKET: readonly Shape[] = [
  { fill: 'red', d: 'M-21-7-33-15-29-6ZM-21 7-33 15-29 6Z', edge: 2 },
  { fill: 'cream', d: 'M0 0C-5-8-18-9-30-7L-30 7C-18 9-5 8 0 0Z', edge: 2.5 },
  { fill: 'teal', d: { x: -15, r: 3.6 }, edge: 1.8 },
]

/** The flame of a rocket in the warp, this far out behind the body; it is drawn before the rest. */
export const flameOf = (length: number) => `M-29-5 ${-29 - length} 0-29 5Z`

/** The pointer's flame, drawn at its longest unit: it is moved behind the body and stretched. */
export const FLAME: Shape = { fill: 'orange', d: 'M1-5-16 0 1 5Z', edge: 2 }

/** The docking ring (D1, D-131): `sun` dashes on a solid `ink` ring. A press stamps the same one. */
export const RING = { r: 12, edge: 5.4, line: 2.4, dash: '4 3.3' } as const

/** The aiming mark (A1, D-131): the reticle made small, `sun` lines on `ink` ones, and a dot. */
export const MARK = {
  d: 'M7.5 0A7.5 7.5 0 1 1-7.5 0A7.5 7.5 0 1 1 7.5 0M0-11V-7.5M0 11V7.5M-11 0H-7.5M11 0H7.5',
  edge: 5.2,
  line: 1.8,
  dot: { r: 2.1, edge: 1.4 },
} as const
