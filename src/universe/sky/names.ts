// The constellations' names (feature 009, FR-019, contracts/screen.md › Names), for as long as the lines
// show (D-163). The list is sorted, so the brightest gets its place first.
import { palette } from '../../../tokens/generated/tokens.ts'
import type { Lens, Point } from './lens.ts'
import { drawWord, type Box } from './paint.ts'

/** Lower than this a name would lie on the hill's edge: the sine of its height. */
const LOWEST = 0.03
/** A name without room is tried again this much lower, in px. */
const LOWER = 34
const STRENGTH = 0.82

const _at: Point = { x: 0, y: 0 }

/** `stands`: where the middle of each figure is, three by three. */
const place = (stands: Float64Array, i: number, lens: Lens) =>
  stands[i * 3 + 2]! >= LOWEST &&
  lens.project(stands[i * 3]!, stands[i * 3 + 1]!, stands[i * 3 + 2]!, _at)

export interface Names {
  names: readonly string[]
  stands: Float64Array
}

export function drawNames(
  g: CanvasRenderingContext2D,
  { names, stands }: Names,
  lens: Lens,
  room: Box,
  taken: Box[],
) {
  for (let i = 0; i < names.length; i++) {
    if (!place(stands, i, lens)) continue
    const { x, y } = _at
    // Out of sight: no word to measure.
    if (x < room[0] || x > room[2] || y < room[1] - LOWER || y > room[3]) continue
    const style = { colour: palette.cream, gap: 1.8, alpha: STRENGTH }
    if (!drawWord(g, names[i]!, x, y, style, room, taken))
      drawWord(g, names[i]!, x, y + LOWER, style, room, taken)
  }
}
