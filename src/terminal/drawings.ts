// The drawings, as rows of characters for a number of columns (research R8, D-102).
import { terminal } from '../../tokens/generated/terminal.ts'

const LETTERS = [
  '####   ###  #####  ####   ###',
  '#   #   #   #     #      #   #    *',
  '#   #   #   ####  #  ##  #   #   ***',
  '#   #   #   #     #   #  #   #    *',
  '####   ###  #####  ####   ###',
]
const LETTERS_WIDTH = Math.max(...LETTERS.map((row) => row.length))

/** DIEGO✦ in big letters (M2), with a rule where there is room. */
export function patch(columns: number): string[] {
  if (columns >= 40) return [...LETTERS, '-'.repeat(LETTERS_WIDTH)]
  return columns >= LETTERS_WIDTH ? LETTERS : ['* DIEGO *']
}

export const PATCH_ALT = 'DIEGO and a spark in big letters'

/** From empty to the brightest. */
const SHADES = ' .:-=+*#%@'
/** A character is this much of a row's height wide. */
const RATIO = 0.362

/** How bright one point is, 0 to 1. `size`: the hole's radius and the disk's, in rows. */
function light(x: number, y: number, time: number, size: { hole: number; disk: number }): number {
  const { hole, disk } = size
  const distance = Math.hypot(x, y)
  // The side that comes nearer is brighter.
  const side = 0.78 - (0.22 * x) / disk
  let value = 0
  // The far side of the disk, bent over the hole and faintly under it.
  if (distance > hole * 1.12 && distance < hole * 1.68) {
    const waves = 0.9 + 0.1 * Math.sin(Math.atan2(y, x) * 5 - time * 2.2)
    value = (y < 0 ? 0.9 : 0.34) * side * waves
  }
  // The thin ring of light around the hole.
  if (distance > hole * 0.98 && distance <= hole * 1.12) value = y < 0 ? 1 : 0.55
  // The disk, almost edge-on: its near side passes in front.
  const flat = y / Math.max(0.2, 1.5 / disk)
  const along = Math.hypot(x, flat)
  const near = y >= -0.12 * hole
  if (along > hole * 1.2 && along < disk && (near || distance > hole * 1.68)) {
    const bands = 0.84 + 0.16 * Math.sin(Math.atan2(flat, x) * 4 + time * 2.6 - along * 1.4)
    return Math.max(value, (1.45 - (0.85 * along) / disk) * side * bands)
  }
  return distance < hole * 0.98 ? 0 : value
}

/** The black hole (L3), `time` seconds into the turn of its disk. */
export function plot(columns: number, time = 0): string[] {
  const { plotMin, plotMax } = terminal.limit
  const width = Math.max(plotMin, Math.min(columns, plotMax))
  const disk = ((width * RATIO) / 2) * 0.97
  const size = { disk, hole: disk / 2.75 }
  const half = Math.ceil(size.hole * 1.75)
  const rows = Array.from({ length: 2 * half + 1 }, (_, row) => {
    const shades = Array.from({ length: width }, (_, column) => {
      const x = (column - (width - 1) / 2) * RATIO
      const shade = Math.round(light(x, (row - half) * 0.98, time, size) * (SHADES.length - 1))
      return SHADES[Math.max(0, Math.min(SHADES.length - 1, shade))]
    })
    return shades.join('').trimEnd()
  })
  // Only the first and last rows can be empty.
  return rows.filter(Boolean)
}

export const PLOT_ALT = 'The black hole with its bright disk, drawn in characters'
