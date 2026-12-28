// The Moon (feature 009, FR-007): its lit side faces the sun along the sky, and its seas turn with the
// sky's pole, so it is the right way round from every place on Earth.
import { palette } from '../../../tokens/generated/tokens.ts'
import type { Vec } from '../../sky/horizon.ts'
import type { Lens, Point } from './lens.ts'
import { disc } from './paint.ts'

/** A small way along the sky, to see which way something lies on the screen. */
const STEP = 0.02
/** The first soft step beside the shadow's edge. */
const SOFT = 0.16
/** The seas and the bright craters: x, y and size in radii, with the pole at the right. */
const SEAS = [
  [0.35, -0.4, 0.27],
  [0.42, 0.02, 0.24],
  [0.5, 0.42, 0.16],
  [0.1, 0.3, 0.2],
  [0.02, -0.48, 0.3],
] as const
const CRATERS = [
  [-0.52, -0.05, 0.13],
  [-0.35, 0.55, 0.1],
] as const

const _next = { x: 0, y: 0 }

/** The angle on the screen, clockwise from the right, from something at `from` toward `to`. */
export function angleToward(lens: Lens, from: Vec, at: Point, to: Vec): number {
  const x = from[0] + to[0] * STEP
  const y = from[1] + to[1] * STEP
  const z = from[2] + to[2] * STEP
  const length = Math.hypot(x, y, z)
  if (!lens.project(x / length, y / length, z / length, _next)) return 0
  return Math.atan2(_next.y - at.y, _next.x - at.x)
}

/** The lit part with the sun at the right: `edge` is 1 for a new Moon and -1 for a full one. */
function litPart(g: CanvasRenderingContext2D, radius: number, edge: number) {
  const quarter = Math.PI / 2
  g.beginPath()
  g.arc(0, 0, radius, -quarter, quarter)
  g.ellipse(0, 0, Math.abs(edge) * radius, radius, 0, quarter, -quarter, edge > 0)
  g.closePath()
}

export interface MoonLook {
  radius: number
  /** Per cent. */
  lit: number
  /** Where the sun and the sky's pole are, as angles on the screen. */
  sunward: number
  poleward: number
}

export function drawMoon(
  g: CanvasRenderingContext2D,
  at: Point,
  { radius, lit, sunward, poleward }: MoonLook,
) {
  disc(g, at.x, at.y, radius + 2, palette.ink)
  disc(g, at.x, at.y, radius, palette.horizon)
  const edge = 1 - (2 * lit) / 100
  g.save()
  g.translate(at.x, at.y)
  g.rotate(sunward)
  litPart(g, radius, edge)
  g.fillStyle = palette.cream
  g.fill()
  g.clip()
  // The soft step, then the seas: the same ink, thinner.
  g.fillStyle = palette.ink
  g.globalAlpha = 0.35
  g.beginPath()
  g.rect(-radius, -radius, 2 * radius, 2 * radius)
  const inner = Math.min(1, edge + SOFT)
  g.moveTo(0, radius)
  g.arc(0, 0, radius, Math.PI / 2, -Math.PI / 2, true)
  g.ellipse(0, 0, Math.abs(inner) * radius, radius, 0, -Math.PI / 2, Math.PI / 2, inner <= 0)
  g.fill('evenodd')
  g.rotate(poleward - sunward)
  g.globalAlpha = 0.13
  for (const [x, y, size] of SEAS) disc(g, x * radius, y * radius, size * radius, palette.ink)
  g.globalAlpha = 0.5
  for (const [x, y, size] of CRATERS) disc(g, x * radius, y * radius, size * radius, palette.paper)
  g.restore()
}
