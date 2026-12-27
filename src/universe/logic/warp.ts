import { motion } from '../../../tokens/generated/tokens.ts'
import type { Warp } from '../../state/journey-store.ts'

// The warp's clock (data-model.md › Warp; research R3): the launch streaks, the return, and the
// reduced-motion or Continue flight crossfade. The painter and the swap read it; nothing here
// touches the DOM. It holds at full streaks until the new scene has drawn its first frame.

const W = motion.warp
const D = motion.duration

export type WarpStage = 'run' | 'hold' | 'reveal' | 'done'

export interface WarpRun {
  direction: Warp['direction']
  crossfade: boolean
  stage: WarpStage
  /** Milliseconds into the run part. */
  elapsed: number
  /** Milliseconds into the reveal. */
  revealed: number
  swapped: boolean
  /** Milliseconds spent holding for the new scene: the streaks keep flowing meanwhile. */
  held: number
  /** Length of the run part, the swap point in it, and of the reveal, in ms. */
  runMs: number
  swapMs: number
  revealMs: number
}

export type WarpEvents = { swap?: true; revealed?: true; done?: true }

export interface WarpFrame {
  /** Night wash over the scene, 0…1. */
  wash: number
  /** Whether the streaks and the bent light are drawn. */
  streaks: boolean
  /** Eased progress of the streaks, 0…1. */
  progress: number
  /** Camera tilt up, radians (launch only). */
  tilt: number
  /** Cream flash opacity, 0…1. */
  flash: number
  /** Seconds the streaks have flowed while holding (0 outside the hold). */
  drift: number
}

/** The launch, the return to the hero, and the trip to the black hole and back (D-116). */
const LENGTH = { out: D.warp, back: D.warpReturn, far: D.trip, home: D.trip } as const

export function createWarp(direction: Warp['direction'], crossfade: boolean): WarpRun {
  const total = crossfade ? D.reduced : LENGTH[direction]
  const runMs = crossfade ? total / 2 : total - D.warpFlash
  return {
    direction,
    crossfade,
    stage: 'run',
    elapsed: 0,
    revealed: 0,
    swapped: false,
    held: 0,
    runMs,
    swapMs: crossfade ? runMs : runMs * W.swap,
    revealMs: total - runMs,
  }
}

/** Advances the run by `ms`. `ready` says the new scene has drawn its first frame. */
export function stepWarp(run: WarpRun, ms: number, ready: boolean): WarpEvents {
  const events: WarpEvents = {}
  if (run.stage === 'run') {
    run.elapsed = Math.min(run.runMs, run.elapsed + ms)
    if (!run.swapped && run.elapsed >= run.swapMs) {
      run.swapped = true
      events.swap = true
    }
    if (run.elapsed >= run.runMs) run.stage = 'hold'
  } else if (run.stage === 'reveal') {
    run.revealed += ms
    if (run.revealed >= run.revealMs) {
      run.stage = 'done'
      events.done = true
    }
    return events
  }
  if (run.stage === 'hold') run.held += events.swap ? 0 : ms
  // Never in the step that swapped: the new scene must mount and draw first (a crossfade's swap
  // point is the end of its run, so both would otherwise land in one step).
  if (run.stage === 'hold' && ready && !events.swap) {
    run.stage = 'reveal'
    run.revealed = 0
    events.revealed = true
  }
  return events
}

/** Skips to the hold: swaps now if it hadn't. A second skip does nothing. */
export function skipWarp(run: WarpRun): WarpEvents {
  if (run.stage !== 'run') return {}
  run.stage = 'hold'
  run.elapsed = run.runMs
  if (run.swapped) return {}
  run.swapped = true
  return { swap: true }
}

const inOut = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2)

/** What the painter draws now. */
export function warpFrame(run: WarpRun): WarpFrame {
  const r = run.revealMs > 0 ? Math.min(1, run.revealed / run.revealMs) : 1
  if (run.crossfade) {
    const cover = run.stage === 'run' ? run.elapsed / run.runMs : 1
    const wash = run.stage === 'reveal' || run.stage === 'done' ? 1 - r : cover
    return { wash, streaks: false, progress: 0, tilt: 0, flash: 0, drift: 0 }
  }
  const p = run.stage === 'run' ? run.elapsed / run.runMs : 1
  const rise = Math.min(1, run.elapsed / run.swapMs)
  const tilt = run.direction === 'out' && run.stage !== 'done' ? W.tilt * inOut(rise) : 0
  if (run.stage === 'reveal' || run.stage === 'done') {
    return {
      wash: W.wash * (1 - r),
      streaks: false,
      progress: 1,
      tilt,
      flash: W.flashOpacity * (1 - r),
      drift: 0,
    }
  }
  // Holding for the new scene: full streaks that keep flowing, and no flash until the end
  // (research R3: the flash belongs to the reveal).
  if (run.stage === 'hold') {
    const flash = run.held > 0 ? 0 : W.flashOpacity
    return { wash: 1, streaks: true, progress: 1, tilt, flash, drift: run.held / 1000 }
  }
  const wash = run.swapped ? W.wash + (1 - W.wash) * p : W.wash * rise
  const flash = p > W.flash ? (W.flashOpacity * (p - W.flash)) / (1 - W.flash) : 0
  return { wash, streaks: true, progress: inOut(p), tilt, flash, drift: 0 }
}
