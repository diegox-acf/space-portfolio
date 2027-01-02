// The S1 warp painter (research R3, data-model.md › Warp): the night wash, the star streaks, the
// black hole's bent light, the rocket climbing away, and the cream flash, drawn on the
// `universe-warp` canvas as the flight study draws them. One flash per warp (motion.md: never
// more than 3 a second). It reads `warpFrame()`; nothing here keeps time.
import { motion, palette } from '../../../tokens/generated/tokens.ts'
import { flameOf, ROCKET, type Shape } from '../../cursor/shapes.ts'
import type { Lead } from '../logic/lead.ts'
import { seeded } from '../logic/random.ts'
import type { WarpFrame } from '../logic/warp.ts'

const STREAKS = 340
const { puffs: PUFFS, stars: AHEAD } = motion.lead
const COLOURS = [palette.cream, palette.sun, palette.orange] as const
const BENT: readonly [string, number][] = [
  [palette.orangeInk, 0.62],
  [palette.red, 0.5],
  [palette.orange, 0.38],
  [palette.sun, 0.26],
]

interface Streak {
  a: number
  d: number
  c: string
}

export interface WarpPainter {
  /** Sizes the canvas for the stage (CSS px) and pixel ratio. */
  resize: (width: number, height: number, dpr: number) => void
  /**
   * Draws one frame, or clears once when there is nothing to draw. With a `lead`, the visitor's own
   * rocket flies ahead in place of the one that climbs away (D-132).
   */
  draw: (frame: WarpFrame | null, lead?: Lead | null) => void
  /**
   * The stars stretch out of a point, `level` 0…1, on the way through the heliopause (feature 011,
   * D-151); with reduced motion the night colour covers the picture instead (`night`, 0…1).
   */
  stretch: (level: number, x: number, y: number, night: number) => void
}

function pathOf({ d }: Shape): Path2D {
  if (typeof d === 'string') return new Path2D(d)
  const circle = new Path2D()
  circle.arc(d.x, 0, d.r, 0, Math.PI * 2)
  return circle
}

export function createWarpPainter(canvas: HTMLCanvasElement): WarpPainter | null {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const random = seeded(540)
  const streaks: Streak[] = Array.from({ length: STREAKS }, () => ({
    a: random() * Math.PI * 2,
    d: 0.01 + random() * 0.62,
    c: COLOURS[Math.floor(random() * COLOURS.length)]!,
  }))
  const rocket = ROCKET.map((part) => [palette[part.fill], pathOf(part)] as const)
  /** Fills a shape and draws its ink edge. */
  const stamp = (colour: string, path: Path2D) => {
    ctx.fillStyle = colour
    ctx.fill(path)
    ctx.stroke(path)
  }
  /** `turn` in radians. */
  const rocketAt = (
    x: number,
    y: number,
    turn: number,
    long: number,
    wide: number,
    flame: number,
  ) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.scale(long, wide)
    ctx.lineJoin = 'round'
    ctx.lineWidth = 2.2
    ctx.strokeStyle = palette.ink
    stamp(palette.orange, new Path2D(flameOf(flame)))
    for (const [colour, path] of rocket) stamp(colour, path)
    ctx.restore()
  }
  let width = 1
  let height = 1
  let painted = true

  const byColour = [...new Set(streaks.map((s) => s.c))].map(
    (colour) => [colour, streaks.filter((s) => s.c === colour)] as const,
  )
  const trace = (s: Streak, x: number, y: number, d: number, long: number, flat: number) => {
    const cos = Math.cos(s.a)
    const sin = Math.sin(s.a) * flat
    ctx.moveTo(x + cos * d, y + sin * d)
    ctx.lineTo(x + cos * (d + long), y + sin * (d + long))
  }
  const line = (s: Streak, x: number, y: number, d: number, long: number, flat: number) => {
    ctx.strokeStyle = s.c
    ctx.beginPath()
    trace(s, x, y, d, long, flat)
    ctx.stroke()
  }
  const cover = (colour: string, alpha: number) => {
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.fillStyle = colour
    ctx.fillRect(0, 0, width, height)
    ctx.globalAlpha = 1
  }

  const streaksAt = (p: number, drift: number, ahead: boolean) => {
    const u = Math.min(width, height)
    const cx = width * (ahead ? AHEAD.x : 0.7)
    const cy = height * (ahead ? AHEAD.y : 0.32)
    ctx.lineCap = 'round'
    ctx.lineWidth = ((1 + p * 2.4) * u) / 540
    ctx.globalAlpha = 0.3 + 0.7 * p
    const len = ((3 + p * p * 300) * u) / 540
    // While holding, the streaks keep flowing outward and wrap back to the centre.
    const flow = drift * 0.35
    for (const s of streaks) {
      const d = (((s.d + flow) % 0.63) + 0.01) * u * (1 + p * 1.4)
      line(s, cx, cy, d, len, 0.7)
    }
    ctx.globalAlpha = 1
    // The black hole's bent light sweeps past.
    const q = Math.max(0, Math.min(1, (p - 0.3) / 0.45))
    if (q > 0 && q < 1) {
      const x = width * (1.25 - 1.5 * q)
      const y = height * (0.62 - 0.25 * q)
      const s = u * (0.1 + q * 0.4)
      ctx.lineWidth = s * 0.11
      for (const [c, k] of BENT) {
        ctx.strokeStyle = c
        ctx.beginPath()
        ctx.ellipse(x, y, s * (1 + k), s * (0.32 + k * 0.4), -0.18, Math.PI * 1.04, Math.PI * 1.96)
        ctx.stroke()
      }
      ctx.fillStyle = palette.ink
      ctx.beginPath()
      ctx.arc(x, y, s * 0.42, 0, Math.PI * 2)
      ctx.fill()
    }
    if (ahead) return
    // The rocket climbs and shrinks into the distance. Its flame grows with the speed.
    const size = (u / 540) * (2.2 - 1.8 * p)
    const x = width * (0.42 + 0.3 * p)
    const y = height * (0.86 - 0.55 * p)
    rocketAt(x, y, -1, size, size, 17 + p * 20)
  }

  /** The visitor's rocket on its way to the ship, and the puffs behind it. */
  const leadAt = (lead: Lead) => {
    ctx.strokeStyle = palette.ink
    for (let i = 0; i < lead.puffs.length; i++) {
      const { x, y, size, at } = lead.puffs[i]!
      const age = (lead.clock - at) / PUFFS.gone
      if (age >= 1) continue
      ctx.globalAlpha = 1 - age
      ctx.fillStyle = i % 2 ? palette.sun : palette.orange
      ctx.lineWidth = 1.5 * size
      ctx.beginPath()
      ctx.arc(x, y, size * (3.4 + 3 * age), 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    ctx.globalAlpha = lead.alpha
    const turn = (lead.angle * Math.PI) / 180
    rocketAt(lead.x, lead.y, turn, lead.long, lead.wide, 21 * lead.flame)
    ctx.globalAlpha = 1
  }

  return {
    resize: (w, h, dpr) => {
      width = Math.max(1, w)
      height = Math.max(1, h)
      const pw = Math.round(width * dpr)
      const ph = Math.round(height * dpr)
      if (canvas.width !== pw) canvas.width = pw
      if (canvas.height !== ph) canvas.height = ph
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      painted = true
    },
    draw: (frame, lead = null) => {
      const empty = !frame || (frame.wash <= 0 && frame.flash <= 0 && !frame.streaks)
      if (empty) {
        if (painted) ctx.clearRect(0, 0, width, height)
        painted = false
        return
      }
      painted = true
      ctx.clearRect(0, 0, width, height)
      if (frame.wash > 0) cover(palette.hill, frame.wash)
      if (frame.streaks) streaksAt(frame.progress, frame.drift, lead !== null)
      // Under the flash: over it, its outline and the ship's would show together (research R8).
      if (lead && lead.alpha > 0) leadAt(lead)
      if (frame.flash > 0) cover(palette.cream, frame.flash)
    },
    stretch: (level, x, y, night) => {
      if (painted) ctx.clearRect(0, 0, width, height)
      painted = level > 0 || night > 0
      if (night > 0) cover(palette.hill, night)
      if (level <= 0) return
      const u = Math.max(width, height)
      ctx.lineCap = 'round'
      ctx.lineWidth = 1 + level
      ctx.globalAlpha = Math.min(1, level * 2)
      // The space around the point stays clear: the lamp is there.
      // One stroke per colour: this is drawn over the 3D, for seconds.
      const long = 2 + level * u * 0.3
      for (const [colour, group] of byColour) {
        ctx.strokeStyle = colour
        ctx.beginPath()
        for (const s of group) trace(s, x, y, (0.05 + s.d) * u, long, 1)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    },
  }
}
