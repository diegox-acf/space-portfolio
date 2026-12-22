// The ink layer (D-055, D-060): the letters while they fall (thin ribbons along a path into the
// disk, stepping cream → sun → orange → red, with a print offset at the first tug, vanishing at
// the event horizon), the flare ring when the name falls in, and the asteroid's impact.
import { palette } from '../../../tokens/generated/tokens.ts'
import {
  GLYPHS,
  IMPACT,
  IMPACT_RING,
  PULL_DURATION,
  PULL_END,
  pullStart,
  type LoopAt,
} from '../logic/loop.ts'
import { onDisk, type DiskFrame, type Glyph } from './geometry.ts'

const COLOURS = [palette.cream, palette.sun, palette.orange, palette.red] as const
const SPARK_PATH =
  'M0 -46 C 5 -10 10 -5 46 0 C 10 5 5 10 0 46 C -5 10 -10 5 -46 0 C -10 -5 -5 -10 0 -46 Z'

let spark: Path2D | null = null
const sparkPath = () => (spark ??= new Path2D(SPARK_PATH))

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

interface Point {
  x: number
  y: number
}

/** One letter's fall: a curve from its place to the disk's edge, then a spiral inward. */
interface Fall {
  /** The disk's centre when planned: a layout change replans the fall. */
  disk: Point
  from: Point
  control: Point
  edge: Point
  angle: number
  turn: 1 | -1
}

const falls: Fall[] = Array.from({ length: GLYPHS }, () => ({
  disk: { x: Number.NaN, y: 0 },
  from: { x: 0, y: 0 },
  control: { x: 0, y: 0 },
  edge: { x: 0, y: 0 },
  angle: 0,
  turn: 1,
}))
const _a: Point = { x: 0, y: 0 }
const _b: Point = { x: 0, y: 0 }

function planFall(m: Glyph, E: DiskFrame, out: Fall) {
  let best = 0
  let bestDistance = Infinity
  for (let i = 0; i < 48; i++) {
    const th = (i / 48) * Math.PI * 2
    onDisk(E, th, 0.95, _a)
    const d = (_a.x - m.x) ** 2 + (_a.y - m.y) ** 2
    if (d < bestDistance) {
      bestDistance = d
      best = th
    }
  }
  onDisk(E, best, 0.95, out.edge)
  out.disk.x = E.c.x
  out.disk.y = E.c.y
  const length = Math.hypot(out.edge.x - m.x, out.edge.y - m.y)
  out.from.x = m.x
  out.from.y = m.y
  out.control.x = (m.x + out.edge.x) / 2
  out.control.y = (m.y + out.edge.y) / 2 - 0.22 * length
  const tx = -E.a.x * Math.sin(best) + E.b.x * Math.cos(best)
  const ty = -E.a.y * Math.sin(best) + E.b.y * Math.cos(best)
  out.angle = best
  out.turn = tx * (out.edge.x - out.control.x) + ty * (out.edge.y - out.control.y) >= 0 ? 1 : -1
}

function alongFall(fall: Fall, E: DiskFrame, u: number, out: Point): Point {
  if (u < 0.5) {
    const w = u / 0.5
    const a = (1 - w) ** 2
    const b = 2 * (1 - w) * w
    const c = w * w
    out.x = a * fall.from.x + b * fall.control.x + c * fall.edge.x
    out.y = a * fall.from.y + b * fall.control.y + c * fall.edge.y
    return out
  }
  const v = (u - 0.5) / 0.5
  return onDisk(E, fall.angle + fall.turn * v * 1.7 * Math.PI, 0.95 - 0.8 * v, out)
}

function paintGlyph(
  ctx: CanvasRenderingContext2D,
  g: Glyph,
  dx: number,
  dy: number,
  colour: string,
) {
  ctx.fillStyle = colour
  if (g.spark) {
    ctx.save()
    ctx.translate(dx, dy)
    ctx.scale(g.scale, g.scale)
    ctx.fill(sparkPath())
    ctx.restore()
  } else {
    ctx.font = g.font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(g.char, dx, dy + g.capHeight / 2)
  }
}

/** Clips out the hole: whatever falls in vanishes at the event horizon. */
function clipHole(ctx: CanvasRenderingContext2D, E: DiskFrame, width: number, height: number) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.arc(E.c.x, E.c.y, E.hole * 1.04, 0, Math.PI * 2)
  ctx.clip('evenodd')
}

function drawFall(
  ctx: CanvasRenderingContext2D,
  i: number,
  g: Glyph,
  E: DiskFrame,
  t: number,
  width: number,
  height: number,
) {
  const linear = (t - pullStart(i)) / PULL_DURATION
  if (linear < 0 || linear >= 1) return
  drew = true
  const fall = falls[i]!
  const moved = fall.from.x !== g.x || fall.from.y !== g.y
  if (moved || fall.disk.x !== E.c.x || fall.disk.y !== E.c.y) planFall(g, E, fall)
  const u = linear ** 1.7
  const p = alongFall(fall, E, u, _a)
  alongFall(fall, E, Math.min(1, u + 0.01), _b)
  let angle = Math.atan2(_b.y - p.y, _b.x - p.x)
  if (angle > Math.PI / 2) angle -= Math.PI
  if (angle < -Math.PI / 2) angle += Math.PI
  let x = p.x
  let y = p.y
  // The first tug: a small lean toward the hole.
  if (linear < 0.16) {
    const d = Math.hypot(E.c.x - g.x, E.c.y - g.y) || 1
    const lean = Math.sin((Math.PI * linear) / 0.16) * g.fontSize * 0.06
    x += ((E.c.x - g.x) / d) * lean
    y += ((E.c.y - g.y) / d) * lean
  }
  const stretch = 1 + 1.6 * smooth(0.12, 0.75, u)
  const size = 1 - 0.8 * smooth(0.22, 0.95, u)
  const step = u < 0.22 ? 0 : u < 0.45 ? 1 : u < 0.7 ? 2 : 3
  const colour = g.spark && step === 0 ? palette.sun : COLOURS[step]!
  const offset = linear < 0.16 ? g.fontSize * 0.045 * (1 - linear / 0.16) : 0
  if (u > 0.5) clipHole(ctx, E, width, height)
  ctx.save()
  ctx.globalAlpha = 1 - smooth(0.9, 1, u)
  ctx.translate(x, y)
  ctx.rotate(angle * smooth(0, 0.3, u))
  ctx.scale(stretch * size, size / stretch)
  // The print offset at the tug, then the wordmark's red shadow while the letter is still whole.
  if (offset > 0) {
    paintGlyph(ctx, g, -offset, -offset * 0.6, palette.red)
    paintGlyph(ctx, g, offset, offset * 0.6, palette.teal)
  }
  if (u < 0.4) paintGlyph(ctx, g, g.shadow, g.shadow, palette.red)
  paintGlyph(ctx, g, 0, 0, colour)
  ctx.restore()
  if (u > 0.5) ctx.restore()
}

/** The impact's shards, made once with a seeded random so every loop cracks the same way. */
interface Shard {
  vx: number
  vy: number
  spin: number
  size: number
  sun: boolean
  points: [number, number][]
}
let shards: Shard[] | null = null
function makeShards(): Shard[] {
  let seed = 5
  const next = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return Array.from({ length: 16 }, (_, j) => {
    const a = (j / 16) * Math.PI * 2 + (next() - 0.5) * 0.4
    const speed = 140 + next() * 220
    const n = 5 + (j % 2)
    return {
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed * 0.7,
      spin: (next() - 0.5) * 9,
      size: 7 + next() * 10,
      sun: j % 4 === 0,
      points: Array.from({ length: n }, (_, q) => {
        const th = (q / n) * Math.PI * 2
        return [Math.cos(th) * (0.6 + next() * 0.5), Math.sin(th) * (0.6 + next() * 0.5)]
      }),
    }
  })
}

function drawImpact(ctx: CanvasRenderingContext2D, M: readonly Glyph[], t: number) {
  const tt = t - IMPACT
  const e = M[2]
  const g = M[3]
  if (tt < 0 || tt >= IMPACT_RING || !e || !g) return
  drew = true
  const x = (e.x + g.x) / 2
  const y = (e.y + g.y) / 2
  const k = e.fontSize / 113
  ctx.save()
  ctx.globalAlpha = 1 - smooth(0.1, 0.45, tt)
  ctx.lineWidth = 3 * k
  ctx.strokeStyle = palette.cream
  ctx.beginPath()
  ctx.ellipse(x, y, (30 + 260 * tt) * k, (20 + 140 * tt) * k, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
  for (const shard of (shards ??= makeShards())) {
    ctx.save()
    ctx.globalAlpha = 1 - smooth(0.35, 0.8, tt)
    ctx.translate(x + shard.vx * tt * k, y + (shard.vy * tt + 160 * tt * tt) * k)
    ctx.rotate(shard.spin * tt)
    ctx.scale(shard.size * k, shard.size * k)
    ctx.beginPath()
    shard.points.forEach(([px, py], q) => (q ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
    ctx.closePath()
    ctx.fillStyle = shard.sun ? palette.sun : palette.cream
    ctx.fill()
    ctx.lineWidth = 2 / (shard.size * k)
    ctx.strokeStyle = palette.ink
    ctx.stroke()
    ctx.restore()
  }
}

/** The flare: a ring bursts out across the disk as the last letter falls in. */
function drawFlare(
  ctx: CanvasRenderingContext2D,
  E: DiskFrame,
  t: number,
  width: number,
  height: number,
) {
  const progress = (t - PULL_END) / IMPACT_RING
  if (progress < 0 || progress >= 1) return
  drew = true
  clipHole(ctx, E, width, height)
  ctx.globalAlpha = 1 - progress
  ctx.lineWidth = Math.max(1, 5 * (1 - progress) * (width / 900))
  ctx.strokeStyle = palette.sun
  ctx.beginPath()
  for (let i = 0; i <= 64; i++) {
    onDisk(E, (i / 64) * Math.PI * 2, 0.3 + progress, _a)
    if (i) ctx.lineTo(_a.x, _a.y)
    else ctx.moveTo(_a.x, _a.y)
  }
  ctx.stroke()
  ctx.restore()
}

/** Whether the disk flares at `t`: two quick flashes as the name falls in (the study's). */
export const flaring = (t: number) =>
  (t >= PULL_END && t < PULL_END + 0.2) || (t >= PULL_END + 0.28 && t < PULL_END + 0.5)

/** Set by each drawing step that puts ink down this frame. */
let drew = false

/**
 * Draws this frame's ink and says whether anything was drawn. The canvas is cleared only when the
 * last frame drew (`wasDrawn`): an empty canvas left alone costs the compositor nothing.
 */
export function drawInk(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  loop: LoopAt | null,
  M: readonly Glyph[],
  E: DiskFrame,
  wasDrawn = true,
): boolean {
  if (wasDrawn) ctx.clearRect(0, 0, width, height)
  drew = false
  if (!loop) return false
  for (let i = 0; i < GLYPHS; i++) {
    const g = M[i]
    if (g && loop.letters[i]?.state === 'pulled') drawFall(ctx, i, g, E, loop.t, width, height)
  }
  drawImpact(ctx, M, loop.t)
  drawFlare(ctx, E, loop.t, width, height)
  return drew
}
