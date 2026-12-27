// The texts that fall into the black hole (feature 006, R6): the stream of old commits and the
// abandoned projects (pick V2), and what visitors feed it (pick E2). Drawn on the ink canvas over the
// 3D, only ever with fillText and strokeText: whatever is typed is a picture of letters.
import { Vector3, type PerspectiveCamera } from 'three'
import { layout, motion, palette } from '../../../tokens/generated/tokens.ts'
import { graphemes, inLine } from '../../lib/graphemes.ts'
import type { Meal } from '../../state/void-store.ts'
import {
  aimFall,
  alongFall,
  createDiskFrame,
  createFall,
  fallAlpha,
  fallEase,
  fallSize,
  fallStep,
  fallStretch,
  planFall,
  smooth,
  upright,
  type Point,
} from '../logic/fall-path.ts'
import {
  alongNoodle,
  calmAlpha,
  createNoodle,
  layNoodle,
  noodleAlpha,
  noodleSize,
  noodleStep,
  noodleStretch,
  stepNoodle,
  type Noodle,
  type OnNoodle,
} from '../logic/noodle.ts'
import {
  createStream,
  driftLeft,
  fallen,
  stepStream,
  stillStream,
  type Word,
} from '../logic/void-lines.ts'
import type { BlackHole } from '../observatory/black-hole.ts'
import { diskFrame } from '../overlay/geometry.ts'
import { COLOURS, clipHole } from '../overlay/ink.ts'

const W = motion.void.words

/** The study's sizes, in pixels; `x`, `drift` and `up` in shares of the disk's radius. */
interface Sizes {
  room: number
  word: number
  x: number
  drift: number
  up: number
  meal: number
  /** The first meal's line, and how far below it the next one hangs. */
  top: number
  line: number
  /** How much lower a still text hangs: on a phone, under the bar's second row. */
  calm: number
}
const LAPTOP: Sizes = {
  room: 5,
  word: 18,
  x: 0.8,
  drift: 0.9,
  up: 0.52,
  meal: 32,
  top: 118,
  line: 34,
  calm: 0,
}
const PHONE: Sizes = {
  room: 3,
  word: 13,
  x: 0.5,
  drift: 0.9,
  up: 0.55,
  meal: 20,
  top: 84,
  line: 22,
  calm: 22,
}
/** The ink edge around a letter: drifting, and once it falls. */
const EDGE = { word: 5, fall: 4 }
/** Room between a text and the screen's or the card's edge. */
const MARGIN = 18
/** How fast the words make room for a card that opens, per second. */
const ASIDE = 3
const RISO = layout.nudge.riso

const font = (size: number) => `${layout.fontWeight.heavy} ${size}px ${layout.font.display}`
const FONTS = new Map(
  [LAPTOP, PHONE].map((size) => [size, { word: font(size.word), meal: font(size.meal) }]),
)

/** A line cut into signs, each at its place from the line's middle. */
interface Line {
  signs: readonly string[]
  xs: readonly number[]
  width: number
}

function measure(ctx: CanvasRenderingContext2D, text: string, font: string): Line {
  ctx.font = font
  const signs = inLine(graphemes(text))
  const widths = signs.map((sign) => ctx.measureText(sign).width)
  const width = widths.reduce((sum, w) => sum + w, 0)
  let x = -width / 2
  const xs = widths.map((w) => {
    x += w
    return x - w / 2
  })
  return { signs, xs, width }
}

interface Eaten {
  id: number
  line: Line
  noodle: Noodle
  /** Its middle and its height on screen, where it was put. */
  x: number
  y: number
}

export interface VoidWordsFrame {
  /** Seconds since the last frame, 0 while paused. */
  dt: number
  reduced: boolean
  camera: PerspectiveCamera
  /** The card's left edge, and the sheet's top on a phone; without one, the screen's: texts stay clear. */
  right: number
  bottom: number
}

export interface VoidWords {
  resize: (width: number, height: number, dpr: number) => void
  step: (frame: VoidWordsFrame) => void
  /** Leaves an empty canvas, and forgets the stream. */
  clear: () => void
}

const _hole = new Vector3()
const _look = new Vector3()

export function createVoidWords(
  canvas: HTMLCanvasElement,
  hole: BlackHole,
  texts: readonly string[],
  /** What visitors fed it; `eaten` is called once each is gone. */
  meals: () => readonly Meal[],
  eaten: (id: number) => void,
): VoidWords | null {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const E = createDiskFrame()
  const at: Point = { x: 0, y: 0 }
  const ahead: Point = { x: 0, y: 0 }
  const on: OnNoodle = { x: 0, y: 0, k: 0, angle: 0 }
  let width = 1
  let height = 1
  let size = LAPTOP
  let fonts = FONTS.get(size)!
  let lines: Line[] = []
  let signs: number[] = []
  let longest = 0
  let stream = createStream(size.room)
  /** Per word on screen: the falls of its signs, whether each has begun, and where the card was. */
  let falls = stream.words.map(() => [] as ReturnType<typeof createFall>[])
  let begun = stream.words.map(() => 0)
  let limits = stream.words.map(() => ({ right: 0, bottom: 0 }))
  let still = false
  let blank = true
  /** The last frame drew something. */
  let inked = false
  let eating: Eaten[] = []
  let served: readonly Meal[] = []

  const setSize = (next: Sizes) => {
    size = next
    fonts = FONTS.get(next)!
    // Measured for the other size: what is being eaten starts over.
    eating = []
    served = []
    lines = texts.map((text) => measure(ctx, text, fonts.word))
    signs = lines.map((line) => line.signs.length)
    longest = Math.max(0, ...signs)
    stream = createStream(size.room)
    falls = stream.words.map(() => Array.from({ length: longest }, createFall))
    begun = stream.words.map(() => 0)
    limits = stream.words.map(() => ({ right: width, bottom: height }))
    still = false
  }

  const glyph = (sign: string, colour: string, edge: number) => {
    if (edge > 0) {
      ctx.lineWidth = edge
      ctx.strokeText(sign, 0, 0)
    }
    ctx.fillStyle = colour
    ctx.fillText(sign, 0, 0)
  }

  /** Some signs are past halfway: they vanish at the hole's edge, and are drawn in a second round. */
  let deep = false

  const drawWord = (word: Word, slot: number, faint: number, calm: boolean, inside: boolean) => {
    const line = lines[word.line]
    if (!line) return
    const R = Math.hypot(E.a.x, E.a.y)
    // On screen and clear of the card once it can be read.
    const { right, bottom } = limits[slot]!
    const most = right - MARGIN - line.width / 2
    const x = Math.min(Math.max(E.c.x + word.side * R * size.x, MARGIN + line.width / 2), most)
    const y = Math.min(E.c.y + word.up * R * size.up, bottom - size.word)
    const far = word.side > 0 ? Math.min(R * size.drift, Math.max(0, most - x)) : -R * size.drift
    const dx = calm ? 0 : far * driftLeft(word.t)
    const shown = faint * (calm ? 1 : smooth(0, W.fadeIn / 1000, word.t))
    for (let i = 0; i < line.signs.length; i++) {
      const sign = line.signs[i]!
      const px = x + dx + line.xs[i]!
      const q = calm ? -1 : fallen(word.t, i)
      if (q >= 1 || (inside && q < 0)) continue
      if (q < 0) {
        ctx.save()
        ctx.globalAlpha = shown
        ctx.translate(px, y)
        glyph(sign, palette.cream, EDGE.word)
        ctx.restore()
        continue
      }
      const fall = falls[slot]![i]!
      if (i >= begun[slot]!) {
        begun[slot] = i + 1
        at.x = px
        at.y = y
        planFall(at, E, fall)
      } else if (fall.disk.x !== E.c.x || fall.disk.y !== E.c.y) aimFall(px, y, E, fall)
      const u = fallEase(q)
      if (u > 0.5) deep = true
      if (u > 0.5 !== inside) continue
      alongFall(fall, E, u, at)
      alongFall(fall, E, Math.min(1, u + 0.01), ahead)
      const stretch = fallStretch(u)
      const small = fallSize(u)
      ctx.save()
      ctx.globalAlpha = faint * fallAlpha(u)
      ctx.translate(at.x, at.y)
      ctx.rotate(upright(ahead.x - at.x, ahead.y - at.y) * smooth(0, 0.3, u))
      ctx.scale(stretch * small, small / stretch)
      glyph(sign, COLOURS[fallStep(u)]!, EDGE.fall)
      ctx.restore()
    }
  }

  const drawMeal = (one: Eaten, calm: boolean, right: number, inside: boolean) => {
    const { line, noodle, x, y } = one
    if (calm) {
      if (inside) return
      // Still, so all of it has to fit.
      const fit = Math.min(1, (right - 2 * MARGIN) / line.width)
      ctx.save()
      ctx.globalAlpha = calmAlpha(noodle.t)
      const half = (line.width * fit) / 2
      ctx.translate(Math.max(MARGIN + half, Math.min(right - MARGIN - half, x)), y + size.calm)
      ctx.scale(fit, fit)
      for (let i = 0; i < line.signs.length; i++) {
        ctx.save()
        ctx.translate(line.xs[i]!, 0)
        glyph(line.signs[i]!, palette.cream, EDGE.word)
        ctx.restore()
      }
      ctx.restore()
      return
    }
    for (let i = 0; i < line.signs.length; i++) {
      const s = noodle.at[i]!
      if (s >= noodle.length) continue
      const { x: px, y: py, k, angle } = alongNoodle(noodle, s, on)
      if (k > 0.5) deep = true
      if (px > width + size.meal || k > 0.5 !== inside) continue
      const stretch = noodleStretch(k)
      const small = noodleSize(k)
      ctx.save()
      ctx.globalAlpha = noodleAlpha(k, noodle.t)
      ctx.translate(px, py)
      ctx.rotate(angle)
      ctx.scale(stretch * small, small / Math.sqrt(stretch))
      if (k < 0.3) {
        // The hero's red misprint, while it can still be read.
        ctx.fillStyle = palette.red
        ctx.fillText(line.signs[i]!, RISO, RISO)
      }
      glyph(line.signs[i]!, COLOURS[noodleStep(k)]!, k < 0.3 ? 0 : EDGE.fall)
      ctx.restore()
    }
  }

  const drawAll = (faint: number, reduced: boolean, right: number, inside: boolean) => {
    ctx.font = fonts.word
    for (let slot = 0; slot < stream.words.length; slot++) {
      const word = stream.words[slot]!
      if (word.line >= 0) drawWord(word, slot, faint, still, inside)
    }
    ctx.font = fonts.meal
    for (const one of eating) drawMeal(one, reduced, right, inside)
  }

  /** Takes in what was fed since the last frame, and lets go of what a trip away ended. */
  const serve = (right: number) => {
    const now = meals()
    if (now === served) return
    served = now
    eating = eating.filter((one) => now.some(({ id }) => id === one.id))
    for (const { id, text } of now) {
      if (eating.some((one) => one.id === id)) continue
      const line = measure(ctx, text, fonts.meal)
      // Clear of the card; one too long for that begins at the left edge, where it goes in.
      const left = Math.max(MARGIN, Math.min(E.c.x - line.width / 2, right - MARGIN - line.width))
      const x = left + line.width / 2
      // The lines above it may still hang there.
      let row = 0
      while (eating.some((one) => one.y === size.top + row * size.line)) row++
      const noodle = createNoodle(line.xs.map((from) => x + from))
      eating.push({ id, line, noodle, x, y: size.top + row * size.line })
    }
  }

  const stepMeals = (dt: number, calm: boolean) => {
    for (const one of eating) {
      const { line, noodle, x, y } = one
      let gone: boolean
      if (calm) {
        noodle.t += dt
        gone = calmAlpha(noodle.t) <= 0
      } else {
        layNoodle(noodle, E, x + (line.xs[0] ?? 0), x + (line.xs.at(-1) ?? 0), y)
        gone = stepNoodle(noodle, dt)
      }
      if (gone) eaten(one.id)
    }
  }

  const clear = () => {
    if (blank) return
    blank = true
    inked = false
    ctx.clearRect(0, 0, width, height)
    stream = createStream(size.room)
    still = false
    eating = []
    served = []
  }

  return {
    resize: (w, h, dpr) => {
      const pw = Math.round(w * dpr)
      const ph = Math.round(h * dpr)
      if (canvas.width !== pw) canvas.width = pw
      if (canvas.height !== ph) canvas.height = ph
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = palette.ink
      width = w
      height = h
      const next = w < layout.breakpoint.card ? PHONE : LAPTOP
      if (next !== size || lines.length === 0) setSize(next)
    },
    step: ({ dt, reduced, camera, right, bottom }) => {
      blank = false
      // How far in front of the camera the hole is: behind it, or right beside it, there is no disk
      // on screen to fall into.
      hole.group.getWorldPosition(_hole).sub(camera.position)
      const reach = hole.outer * hole.group.scale.x
      const depth = _hole.dot(camera.getWorldDirection(_look))
      const faint = smooth(reach, reach * 1.4, depth)
      if (faint > 0) diskFrame(hole, camera, width, height, E)
      serve(right)
      stepMeals(dt, reduced)
      if (reduced) {
        if (!still) stillStream(stream, lines.length)
        still = true
      } else {
        if (still) stream = createStream(size.room)
        still = false
        stepStream(stream, dt, signs)
      }
      if (inked) ctx.clearRect(0, 0, width, height)
      inked = faint > 0
      if (!inked) return
      const aside = 1 - Math.exp(-ASIDE * dt)
      for (let slot = 0; slot < stream.words.length; slot++) {
        const word = stream.words[slot]!
        if (word.line < 0) continue
        const limit = limits[slot]!
        const fresh = word.t === 0 || still
        limit.right += (right - limit.right) * (fresh ? 1 : aside)
        limit.bottom += (bottom - limit.bottom) * (fresh ? 1 : aside)
        if (fresh) begun[slot] = 0
      }
      deep = false
      drawAll(faint, reduced, right, false)
      if (!deep) return
      // One clip for all of them: one each costs more than drawing the signs.
      clipHole(ctx, E, width, height)
      drawAll(faint, reduced, right, true)
      ctx.restore()
    },
    clear,
  }
}
