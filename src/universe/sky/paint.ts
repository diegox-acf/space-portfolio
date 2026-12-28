// What the sky's 2D canvas shows (feature 009, research R5): the shapes of the picked study. Colours are
// the palette's; nothing here knows about time or places.
import { skyMotion } from '../../../tokens/generated/sky.ts'
import { palette } from '../../../tokens/generated/tokens.ts'
import type { PlanetName } from '../../sky/bodies.ts'
import type { Lens, Point } from './lens.ts'

type Canvas = CanvasRenderingContext2D
const { twinkle } = skyMotion

export function disc(g: Canvas, x: number, y: number, radius: number, colour: string) {
  g.beginPath()
  g.arc(x, y, radius, 0, Math.PI * 2)
  g.fillStyle = colour
  g.fill()
}

/** A star's size on the screen, in px (data-model.md › Star). */
export const starRadius = (mag: number) => 0.62 * 1.33 ** (6 - mag)
const starAlpha = (mag: number) => Math.min(1, Math.max(0.5, 1.02 - mag * 0.075))

const TINTS = 8
const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))
/** From cream to sun-yellow, in steps the eye can't tell apart. */
const COLOURS = Array.from({ length: TINTS }, (_, i) => {
  const [from, to] = [channels(palette.cream), channels(palette.sun)]
  const mixed = from.map((value, k) => Math.round(value + ((to[k]! - value) * i) / (TINTS - 1)))
  return `rgb(${mixed.join(' ')})`
})

/** The stars, ready to draw: `dirs` holds north, west and up of each, three by three. */
export interface Field {
  count: number
  dirs: Float64Array
  mag: Float32Array
  radius: Float32Array
  alpha: Float32Array
  colour: Uint8Array
  /** Its own place in the twinkling. */
  phase: Float32Array
}

export function createField(count: number, mag: Float32Array, tint: Float32Array): Field {
  return {
    count,
    dirs: new Float64Array(count * 3),
    mag,
    radius: Float32Array.from(mag, starRadius),
    alpha: Float32Array.from(mag, starAlpha),
    colour: Uint8Array.from(tint, (value) => Math.round(value * (TINTS - 1))),
    phase: Float32Array.from(mag, (_, i) => (i * 2.399) % (Math.PI * 2)),
  }
}

const _at: Point = { x: 0, y: 0 }
const _to: Point = { x: 0, y: 0 }

/** The faintest first, so the bright ones lie on top. `now` in ms, or null to hold still. */
export function drawStars(
  g: Canvas,
  field: Field,
  shown: number,
  lens: Lens,
  width: number,
  height: number,
  now: number | null,
) {
  const { dirs, mag, radius, alpha, colour, phase } = field
  for (let i = Math.min(shown, field.count) - 1; i >= 0; i--) {
    const high = dirs[i * 3 + 2]!
    if (high < 0 || !lens.project(dirs[i * 3]!, dirs[i * 3 + 1]!, high, _at)) continue
    const { x, y } = _at
    if (x < -5 || x > width + 5 || y < -5 || y > height) continue
    let bright = alpha[i]!
    if (now !== null && mag[i]! < twinkle.downTo) {
      const own = phase[i]!
      const wave = Math.sin(now / twinkle.every + own * 5) * Math.sin(now / twinkle.beat + own)
      bright *= 1 - twinkle.amount + twinkle.amount * wave
    }
    g.globalAlpha = bright
    g.fillStyle = COLOURS[colour[i]!]!
    const r = radius[i]!
    if (r < 1) g.fillRect(x - r, y - r, r * 2, r * 2)
    else {
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
    }
  }
  g.globalAlpha = 1
}

/** A constellation's lines: `dirs` of its points three by three, and each star's size. */
export interface Lines {
  dirs: Float64Array
  pairs: readonly number[]
  gaps: Float32Array
}

/** Lines stop short of their stars, and at the horizon. */
export function drawLines(g: Canvas, figures: readonly Lines[], lens: Lens, width: number) {
  g.beginPath()
  for (const { dirs, pairs, gaps } of figures) {
    for (let i = 0; i < pairs.length; i += 2) {
      const turned = dirs[pairs[i]! * 3 + 2]! < dirs[pairs[i + 1]! * 3 + 2]!
      // From the higher star to the lower one.
      const a = pairs[turned ? i + 1 : i]!
      const b = pairs[turned ? i : i + 1]!
      const az = dirs[a * 3 + 2]!
      const bz = dirs[b * 3 + 2]!
      if (az <= 0) continue
      // How much of the way is above the horizon.
      const share = bz < 0 ? az / (az - bz) : 1
      const ax = dirs[a * 3]!
      const ay = dirs[a * 3 + 1]!
      const x = ax + (dirs[b * 3]! - ax) * share
      const y = ay + (dirs[b * 3 + 1]! - ay) * share
      const z = az + (bz - az) * share
      const length = Math.hypot(x, y, z)
      if (!lens.project(ax, ay, az, _at)) continue
      if (!lens.project(x / length, y / length, z / length, _to)) continue
      const dx = _to.x - _at.x
      const dy = _to.y - _at.y
      const d = Math.hypot(dx, dy)
      const from = gaps[a]!
      const to = share < 1 ? 0 : gaps[b]!
      if (d < from + to + 2 || d > width * 1.5) continue
      g.moveTo(_at.x + (dx / d) * from, _at.y + (dy / d) * from)
      g.lineTo(_to.x - (dx / d) * to, _to.y - (dy / d) * to)
    }
  }
  g.lineWidth = 1.2
  g.strokeStyle = palette.cream
  g.globalAlpha = 0.36
  g.stroke()
  g.globalAlpha = 1
}

interface Paint {
  colour: string
  /** From, to (in radii, down the disc) and colour. */
  bands?: readonly (readonly [number, number, string])[]
  dots?: readonly (readonly [number, number, number, string])[]
  ring?: true
}

const { cream, sun, orange, orangeInk, red, paper, ink } = palette
/** The planets as the solar system prints them (feature 004). */
const PLANETS: Record<PlanetName, Paint> = {
  Mercury: {
    colour: cream,
    dots: [
      [-0.35, -0.2, 0.24, orangeInk],
      [0.3, 0.3, 0.2, orangeInk],
      [0.25, -0.45, 0.14, orangeInk],
    ],
  },
  Venus: {
    colour: sun,
    bands: [
      [-0.62, -0.42, cream],
      [-0.12, 0.1, cream],
      [0.44, 0.62, cream],
    ],
  },
  Mars: {
    colour: red,
    dots: [
      [-0.3, 0.1, 0.3, orangeInk],
      [0.35, -0.1, 0.22, orangeInk],
      [0.05, 0.45, 0.18, orangeInk],
      [0, -1.12, 0.42, paper],
    ],
  },
  Jupiter: {
    colour: cream,
    bands: [
      [-0.78, -0.6, orange],
      [-0.44, -0.2, orange],
      [0.02, 0.26, orangeInk],
      [0.44, 0.6, orange],
    ],
    dots: [[0.3, 0.32, 0.2, red]],
  },
  Saturn: {
    colour: sun,
    bands: [
      [-0.5, -0.28, cream],
      [0.1, 0.3, orange],
    ],
    ring: true,
  },
}
const TILT = -0.22

function halfRing(g: Canvas, radius: number, from: number) {
  for (const [size, wide, colour] of [
    [2.02, 0.95, ink],
    [2.02, 0.62, cream],
    [1.98, 0.16, orange],
  ] as const) {
    g.beginPath()
    g.ellipse(0, 0, size * radius, size * radius * 0.32, 0, from, from + Math.PI)
    g.lineWidth = wide * radius * 0.55
    g.strokeStyle = colour
    g.stroke()
  }
}

export function drawPlanet(g: Canvas, at: Point, radius: number, name: PlanetName) {
  const { colour, bands = [], dots = [], ring } = PLANETS[name]
  g.save()
  g.translate(at.x, at.y)
  g.rotate(TILT)
  if (ring) halfRing(g, radius, Math.PI)
  disc(g, 0, 0, radius + 1.8, ink)
  g.save()
  g.beginPath()
  g.arc(0, 0, radius, 0, Math.PI * 2)
  g.clip()
  g.fillStyle = colour
  g.fillRect(-radius, -radius, 2 * radius, 2 * radius)
  for (const [from, to, band] of bands) {
    g.fillStyle = band
    g.fillRect(-radius, from * radius, 2 * radius, (to - from) * radius)
  }
  for (const [x, y, size, dot] of dots) disc(g, x * radius, y * radius, size * radius, dot)
  // The poster's one step of shade, away from the light at the top left.
  g.globalAlpha = 0.3
  g.beginPath()
  g.arc(0, 0, radius * 1.02, 0, Math.PI * 2)
  g.arc(-0.34 * radius, -0.3 * radius, radius * 1.05, 0, Math.PI * 2, true)
  g.fillStyle = ink
  g.fill('evenodd')
  g.restore()
  if (ring) halfRing(g, radius, 0)
  g.restore()
}

/** Left, top, right, bottom. */
export type Box = readonly [number, number, number, number]
export const touches = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]

export interface WordStyle {
  colour: string
  size?: number
  gap?: number
  alpha?: number
}
function setType(g: Canvas, { size = 11, gap = 1.4 }: WordStyle) {
  g.font = `700 ${size}px system-ui, "Segoe UI", sans-serif`
  g.letterSpacing = `${gap}px`
}

/** The room a word takes, centred on `x` and standing on `y`. */
export function wordBox(g: Canvas, word: string, x: number, y: number, style: WordStyle): Box {
  setType(g, style)
  const half = g.measureText(word).width / 2 + 3
  return [x - half, y - (style.size ?? 11), x + half, y + 5]
}

/** Prints it, with an edge of sky so lines and stars don't cross the letters. */
export function printWord(g: Canvas, word: string, x: number, y: number, style: WordStyle) {
  const { colour, gap = 1.4, alpha = 1 } = style
  setType(g, style)
  g.globalAlpha = alpha
  g.textAlign = 'center'
  g.lineJoin = 'round'
  g.lineWidth = 3.5
  g.strokeStyle = palette.sky
  g.strokeText(word, x + gap / 2, y)
  g.fillStyle = colour
  g.fillText(word, x + gap / 2, y)
  g.globalAlpha = 1
}

/** Prints a word in capitals, unless it leaves `room` or something is in its way. */
export function drawWord(
  g: Canvas,
  text: string,
  x: number,
  y: number,
  style: WordStyle,
  room: Box,
  taken: Box[],
): boolean {
  const word = text.toUpperCase()
  const box = wordBox(g, word, x, y, style)
  if (box[0] < room[0] || box[1] < room[1] || box[2] > room[2] || box[3] > room[3]) return false
  if (taken.some((other) => touches(box, other))) return false
  taken.push(box)
  printWord(g, word, x, y, style)
  return true
}
