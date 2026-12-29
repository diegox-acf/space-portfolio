// The constellations' names (feature 009, FR-019, contracts/screen.md › Names): while the view moves, and
// for the figure under a resting mouse. The list is sorted, so the brightest gets its place first.
import { palette } from '../../../tokens/generated/tokens.ts'
import type { Lens, Point } from './lens.ts'
import { drawWord, type Box } from './paint.ts'

/** A mouse this near to a figure's middle rests on it, in px (study). */
const REACH = 70
/** Lower than this a name would lie on the hill's edge: the sine of its height. */
const LOWEST = 0.03
/** A name without room is tried again this much lower, in px. */
const LOWER = 34
const STRENGTH = 0.82
const FAINTEST = 0.02

const _at: Point = { x: 0, y: 0 }

/** `stands`: where the middle of each figure is, three by three. */
const place = (stands: Float64Array, i: number, lens: Lens) =>
  stands[i * 3 + 2]! >= LOWEST &&
  lens.project(stands[i * 3]!, stands[i * 3 + 1]!, stands[i * 3 + 2]!, _at)

/** Which figure a point rests on, or -1. */
export function figureAt({ x, y }: Point, stands: Float64Array, lens: Lens): number {
  let [best, found] = [REACH, -1]
  for (let i = 0; i < stands.length / 3; i++) {
    if (!place(stands, i, lens)) continue
    const away = Math.hypot(_at.x - x, _at.y - y)
    if (away < best) [best, found] = [away, i]
  }
  return found
}

export interface Names {
  names: readonly string[]
  stands: Float64Array
  /** 0 to 1. */
  amount: number
  /** The figure under the mouse, or -1. */
  over: number
}

export function drawNames(
  g: CanvasRenderingContext2D,
  { names, stands, amount, over }: Names,
  lens: Lens,
  room: Box,
  taken: Box[],
) {
  if (amount <= FAINTEST && over < 0) return
  for (let i = 0; i < names.length; i++) {
    const alpha = (i === over ? 1 : amount) * STRENGTH
    if (alpha <= FAINTEST || !place(stands, i, lens)) continue
    const { x, y } = _at
    // Out of sight: no word to measure.
    if (x < room[0] || x > room[2] || y < room[1] - LOWER || y > room[3]) continue
    const style = { colour: palette.cream, gap: 1.8, alpha }
    if (!drawWord(g, names[i]!, x, y, style, room, taken))
      drawWord(g, names[i]!, x, y + LOWER, style, room, taken)
  }
}
