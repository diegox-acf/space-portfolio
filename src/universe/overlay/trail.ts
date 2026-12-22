// The asteroid's way in (D-055): a straight line at constant speed from the upper left to the
// middle of the name, and its comet trail in three tapered bands, cut away around the rock.
import { palette } from '../../../tokens/generated/tokens.ts'
import { IMPACT, ROCK_START, TRAIL_FADE } from '../logic/loop.ts'
import type { Glyph } from './geometry.ts'

export interface Flight {
  /** Whether the rock shows (it hides at the impact). */
  rock: boolean
  /** Whether the trail shows (it shrinks for a moment after the impact). */
  trail: boolean
  x: number
  y: number
  /** Direction of travel. */
  dx: number
  dy: number
  /** The rock's radius in px. */
  r: number
  /** How long the trail is, in px. */
  run: number
}

export const createFlight = (): Flight => ({
  rock: false,
  trail: false,
  x: 0,
  y: 0,
  dx: 1,
  dy: 0,
  r: 0,
  run: 0,
})

/** Where the rock starts, as fractions of the stage: off the left edge, near the top. */
const FROM = { x: -0.14, y: 0.1 }
/** The rock's radius as a share of the cap height. */
const SIZE = 0.42

/** The rock and trail at time `t`, aimed at the impact between E and G (glyphs 2 and 3). */
export function flightAt(
  t: number,
  active: boolean,
  M: readonly Glyph[],
  width: number,
  height: number,
  out: Flight,
): Flight {
  out.rock = active && t >= ROCK_START && t < IMPACT
  out.trail = active && t >= ROCK_START && t < IMPACT + TRAIL_FADE
  const e = M[2]
  const g = M[3]
  if (!out.trail || !e || !g) {
    out.rock = out.trail = false
    return out
  }
  const ix = (e.x + g.x) / 2
  const iy = (e.y + g.y) / 2
  const sx = FROM.x * width
  const sy = FROM.y * height
  const along = Math.min(1, (t - ROCK_START) / (IMPACT - ROCK_START))
  const length = Math.hypot(ix - sx, iy - sy)
  out.x = sx + (ix - sx) * along
  out.y = sy + (iy - sy) * along
  out.dx = (ix - sx) / length
  out.dy = (iy - sy) / length
  out.r = e.capHeight * SIZE
  out.run = along * length * (t < IMPACT ? 1 : 1 - (t - IMPACT) / TRAIL_FADE)
  return out
}

/** The bands, outermost first: half-width and length as shares of the rock and trail. */
const BANDS = [
  { half: 0.95, length: 1, color: palette.orange, edge: true },
  { half: 0.62, length: 0.78, color: palette.sun, edge: false },
  { half: 0.3, length: 0.55, color: palette.cream, edge: false },
] as const

/** Draws the trail and says whether it drew; cleared only when the last frame drew (`wasDrawn`). */
export function drawTrail(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  flight: Flight,
  wasDrawn = true,
): boolean {
  if (wasDrawn) ctx.clearRect(0, 0, width, height)
  if (!flight.trail) return false
  const { x, y, dx, dy, r } = flight
  const nx = -dy
  const ny = dx
  const length = Math.min(flight.run, r * 7)
  if (length <= 0) return false
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.arc(x, y, r * 0.9, 0, Math.PI * 2)
  ctx.clip('evenodd')
  for (const band of BANDS) {
    ctx.beginPath()
    ctx.moveTo(x + nx * r * band.half, y + ny * r * band.half)
    ctx.lineTo(x - dx * length * band.length, y - dy * length * band.length)
    ctx.lineTo(x - nx * r * band.half, y - ny * r * band.half)
    ctx.closePath()
    ctx.fillStyle = band.color
    ctx.fill()
    if (band.edge) {
      ctx.lineWidth = Math.max(1.5, r * 0.07)
      ctx.strokeStyle = palette.ink
      ctx.lineJoin = 'round'
      ctx.stroke()
    }
  }
  ctx.restore()
  return true
}
