// The S1 warp painter (research R3, data-model.md › Warp): the night wash, the star streaks, the
// black hole's bent light, the rocket climbing away, and the cream flash, drawn on the
// `universe-warp` canvas as the flight study draws them. One flash per warp (motion.md: never
// more than 3 a second). It reads `warpFrame()`; nothing here keeps time.
import { palette } from '../../../tokens/generated/tokens.ts'
import { seeded } from '../logic/random.ts'
import type { WarpFrame } from '../logic/warp.ts'

const STREAKS = 340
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
  /** Draws one frame, or clears once when there is nothing to draw. */
  draw: (frame: WarpFrame | null) => void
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
  let width = 1
  let height = 1
  let painted = true

  const streaksAt = (p: number, drift: number) => {
    const u = Math.min(width, height)
    const cx = width * 0.7
    const cy = height * 0.32
    ctx.lineCap = 'round'
    ctx.lineWidth = ((1 + p * 2.4) * u) / 540
    ctx.globalAlpha = 0.3 + 0.7 * p
    const len = ((3 + p * p * 300) * u) / 540
    // While holding, the streaks keep flowing outward and wrap back to the centre.
    const flow = drift * 0.35
    for (const s of streaks) {
      const d = (((s.d + flow) % 0.63) + 0.01) * u * (1 + p * 1.4)
      const cos = Math.cos(s.a)
      const sin = Math.sin(s.a) * 0.7
      ctx.strokeStyle = s.c
      ctx.beginPath()
      ctx.moveTo(cx + cos * d, cy + sin * d)
      ctx.lineTo(cx + cos * (d + len), cy + sin * (d + len))
      ctx.stroke()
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
    // The rocket climbs and shrinks into the distance.
    const rs = (u / 540) * (2.2 - 1.8 * p)
    ctx.save()
    ctx.translate(width * (0.42 + 0.3 * p), height * (0.86 - 0.55 * p))
    ctx.rotate(-1)
    ctx.scale(rs, rs)
    ctx.lineJoin = 'round'
    ctx.lineWidth = 2.2
    ctx.strokeStyle = palette.ink
    ctx.fillStyle = palette.orange
    ctx.beginPath()
    ctx.moveTo(-29, -5)
    ctx.lineTo(-46 - p * 20, 0)
    ctx.lineTo(-29, 5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = palette.red
    ctx.beginPath()
    ctx.moveTo(-21, -7)
    ctx.lineTo(-33, -15)
    ctx.lineTo(-29, -6)
    ctx.closePath()
    ctx.moveTo(-21, 7)
    ctx.lineTo(-33, 15)
    ctx.lineTo(-29, 6)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = palette.cream
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-5, -8, -18, -9, -30, -7)
    ctx.lineTo(-30, 7)
    ctx.bezierCurveTo(-18, 9, -5, 8, 0, 0)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = palette.teal
    ctx.beginPath()
    ctx.arc(-15, 0, 3.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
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
    draw: (frame) => {
      const empty = !frame || (frame.wash <= 0 && frame.flash <= 0 && !frame.streaks)
      if (empty) {
        if (painted) ctx.clearRect(0, 0, width, height)
        painted = false
        return
      }
      painted = true
      ctx.clearRect(0, 0, width, height)
      if (frame.wash > 0) {
        ctx.globalAlpha = Math.min(1, frame.wash)
        ctx.fillStyle = palette.hill
        ctx.fillRect(0, 0, width, height)
        ctx.globalAlpha = 1
      }
      if (frame.streaks) streaksAt(frame.progress, frame.drift)
      if (frame.flash > 0) {
        ctx.globalAlpha = Math.min(1, frame.flash)
        ctx.fillStyle = palette.cream
        ctx.fillRect(0, 0, width, height)
        ctx.globalAlpha = 1
      }
    },
  }
}
