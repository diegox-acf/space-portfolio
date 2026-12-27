// S2 (feature 006, D-117; trap.md › S2): the black hole has the ship. A circle closes on it, the words
// stand on the closed picture while the ship is sent home, and it opens on the ship. Drawn on the
// warp's 2D canvas, in its slot: only one of a warp, a print-in and this can run.
import { layout, palette } from '../../tokens/generated/tokens.ts'
import { reducedMotion } from '../plain/motion-preference.ts'
import { journeyStore } from '../state/journey-store.ts'
import { voidStore } from '../state/void-store.ts'
import { createIris, openness, stepIris, type IrisRun } from './logic/iris.ts'
import type { Stage } from './stage-driver.ts'
import { flightRuntime } from './system/runtime.ts'

/** The cream edge, in pixels. */
const EDGE = layout.nudge.riso + layout.border.thick

/** Paints it over the scene; `at` is the middle of the circle, in shares of the canvas. */
export function drawIris(canvas: HTMLCanvasElement, run: IrisRun, at: { x: number; y: number }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  const open = openness(run)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = palette.hill
  if (run.calm) {
    ctx.globalAlpha = 1 - open
    ctx.fillRect(0, 0, width, height)
  } else {
    const x = at.x * width
    const y = at.y * height
    // Past the farthest corner when it is all the way open.
    const radius = open * Math.hypot(Math.max(x, width - x), Math.max(y, height - y))
    const edge = EDGE * (width / Math.max(1, canvas.clientWidth))
    ctx.beginPath()
    ctx.rect(0, 0, width, height)
    if (radius > 0) ctx.arc(x, y, radius, 0, Math.PI * 2, true)
    ctx.fill('evenodd')
    if (radius > 0 && open < 1) {
      ctx.beginPath()
      ctx.arc(x, y, radius + edge / 2, 0, Math.PI * 2)
      ctx.lineWidth = edge
      ctx.strokeStyle = palette.cream
      ctx.stroke()
    }
  }
  ctx.restore()
}

function wipe(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.restore()
}

/** Plays S2 whenever the journey is `trapped`; the returned function takes it all back. */
export function watchTrap(stage: Stage, canvas: HTMLCanvasElement): () => void {
  let unregister: (() => void) | null = null
  const stop = () => {
    if (!unregister) return
    unregister()
    unregister = null
    voidStore().getState().name(false)
    wipe(canvas)
  }
  const start = () => {
    if (unregister) return
    const run = createIris(reducedMotion())
    unregister = stage.register(
      {
        frame: (_now, delta) => {
          const event = stepIris(run, delta * 1000)
          if (event === 'closed') {
            journeyStore().getState().sent()
            voidStore().getState().name(true)
          } else if (event === 'opens') voidStore().getState().name(false)
          if (event !== 'done') return drawIris(canvas, run, flightRuntime().iris)
          stop()
          journeyStore().getState().released()
        },
      },
      'warp',
    )
  }
  const unsubscribe = journeyStore().subscribe(({ phase }) => {
    if (phase === 'trapped') start()
    // Released, or stopped from outside: a failure, plain view.
    else stop()
  })
  if (journeyStore().getState().phase === 'trapped') start()
  return () => {
    unsubscribe()
    stop()
  }
}
