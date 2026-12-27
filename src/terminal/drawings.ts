// The drawings, as rows of characters for a number of columns (research R8, D-102; D-118).
import { graphemes, inLine } from '../lib/graphemes.ts'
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

/** A character is this many times as high as it is wide, in the hole that eats a text (C2). */
const HIGH = 2.05
/** How far round a letter goes, in radians, and how often the disk glints, per second. */
const TURNS = 5
const GLINT = 9

/** A stretch of a row; `bright`: letters of the text. */
export interface Run {
  text: string
  bright: boolean
  /** A sign that another font draws, in a box of this many characters, so it moves nothing. */
  box?: number
}

/** Emoji and East Asian signs are about this many of VT323's narrow characters wide. */
const WIDE = 3
const IS_WIDE =
  /[\p{Extended_Pictographic}\p{RI}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303F\uFF00-\uFF60]/u
/** A sign, or an Arabic word, which is one piece. */
const cellsOf = (sign: string) =>
  /^[ -~]*$/.test(sign) ? 1 : IS_WIDE.test(sign) ? WIDE : graphemes(sign).length

interface Meal {
  text: string
  width: number
  pieces: { sign: string; cells: number; at: number }[]
}
let meal: Meal | undefined

/** The text as it stands on the top row, as much of it as fits; kept, for the next picture. */
function lineUp(text: string, width: number): Meal['pieces'] {
  if (meal?.text === text && meal.width === width) return meal.pieces
  const signs: string[] = []
  let room = width
  for (const sign of graphemes(text))
    if ((room -= cellsOf(sign)) >= 0) signs.push(sign)
    else break
  const pieces = inLine(signs).map((sign) => ({ sign, cells: cellsOf(sign), at: 0 }))
  const total = pieces.reduce((sum, { cells }) => sum + cells, 0)
  let at = Math.floor((width - total) / 2)
  for (const piece of pieces) {
    piece.at = at
    at += piece.cells
  }
  meal = { text, width, pieces }
  return pieces
}

/** The hole and its disk at rest, as rows of single characters. */
function hole(columns: number, rows: number): string[][] {
  const cx = (columns - 1) / 2
  const cy = (rows - 1) / 2
  const radius = cy * 0.56
  const at = (column: number, row: number) => {
    const x = (column - cx) / HIGH
    const y = row - cy
    const distance = Math.hypot(x, y)
    // 0 in the middle of the disk, 1 at its edge.
    const along = Math.hypot(x / (cx / HIGH), y / 1.15)
    const shade = (shades: string) =>
      shades[Math.min(shades.length - 1, Math.floor(((1 - along) / 0.7) * (shades.length - 0.1)))]!
    if (y > 0.4 && along < 1 && along > 0.3) return shade('=+*#')
    if (distance < radius) return ' '
    if (distance < radius + 0.75) return '@'
    if (y < 0 && distance < radius + 1.7) return '*'
    if (along < 1) return shade('-=+*#')
    return y > 0 && distance < radius + 1.4 ? ':' : ' '
  }
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (__, column) => at(column, row)),
  )
}

const resting = new Map<string, string[][]>()

/**
 * A text on its way into a black hole drawn in characters, `ms` after it was fed: its letters stand on
 * the top row, then circle the hole and fall in, and the drawing folds up. Null once it is over. With
 * `still` it only stands there for a moment (reduced motion). `room`: the rows that show at once; the
 * drawing is never higher, so on a phone with its keyboard open it is a small one.
 */
export function feeding(
  text: string,
  { columns, room = Infinity, still = false }: { columns: number; room?: number; still?: boolean },
  ms: number,
): Run[][] | null {
  const {
    void: least,
    voidFold,
    voidCalm,
    voidRead,
    voidLead,
    voidLeads,
    voidFall,
    voidAfter,
  } = terminal.time
  const { plotMin } = terminal.limit
  const wide = columns >= 61
  // Odd, so the hole has a middle column.
  const width = wide ? 61 : Math.max(plotMin - 1, Math.min(39, columns - 1 + (columns % 2)))
  const rows = Math.min(wide ? 13 : 11, Math.max(3, room - 1 + (room % 2 || 0)))
  const cx = (width - 1) / 2
  const cy = (rows - 1) / 2
  const letters = lineUp(text, width)
  const lead = Math.min(voidLead, voidLeads / Math.max(1, letters.length))
  const over = Math.max(least, voidRead + letters.length * lead + voidAfter)
  const folded = still ? 0 : Math.max(0, Math.ceil((ms - over) / voidFold))
  if (still ? ms >= voidCalm : folded > cy) {
    // Eaten: nothing of it is kept.
    meal = undefined
    return null
  }

  const size = `${width}x${rows}`
  let base = resting.get(size)
  if (!base) resting.set(size, (base = hole(width, rows)))
  const glint = Math.floor((ms / 1000) * GLINT)
  const cells = base.map((row) =>
    row.map((shade, column) =>
      !still && '-=+*#'.includes(shade) && (column * 7 + glint) % 11 === 0 ? '.' : shade,
    ),
  )
  /** Which letter is where, by its first cell; the others under it are taken too. */
  const taken = new Map<number, number>()
  letters.forEach(({ sign, cells: wideness, at }, i) => {
    const fallen = still ? 0 : (ms - voidRead - i * lead) / voidFall
    if (fallen >= 1) return
    const from = at + (wideness - 1) / 2
    let x = at
    let y = 0
    if (fallen > 0) {
      const u = fallen * fallen
      const out = (from - cx) / HIGH
      const radius = Math.hypot(cy, out) * (1 - u) + cy * 0.56 * 0.2 * u
      const angle = Math.atan2(-cy, out) - u * TURNS
      x = Math.round(cx + Math.cos(angle) * radius * HIGH - (wideness - 1) / 2)
      y = Math.round(cy + Math.sin(angle) * radius * (1 - 0.45 * u))
    }
    const line = cells[y]
    if (!line || x < 0 || x + wideness > width) return
    // Where two meet, the one before hides the other.
    const under = Array.from({ length: wideness }, (_, k) => y * width + x + k)
    if (under.some((cell) => taken.has(cell))) return
    under.forEach((cell, k) => {
      taken.set(cell, wideness)
      line[x + k] = k === 0 ? sign : ''
    })
  })
  return cells.slice(folded, rows - folded).map((row, i) => {
    const runs: Run[] = []
    row.forEach((sign, column) => {
      if (sign === '') return
      const box = taken.get((i + folded) * width + column)
      const bright = box !== undefined
      const last = runs.at(-1)
      if (bright && !/^[ -~]$/.test(sign)) runs.push({ text: sign, bright, box })
      else if (last?.bright === bright && last.box === undefined) last.text += sign
      else runs.push({ text: sign, bright })
    })
    return runs
  })
}
