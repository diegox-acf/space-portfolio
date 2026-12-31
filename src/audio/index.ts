// The sounds, in a file of their own (feature 010, D-148): fetched when the browser is idle, never by a
// muted visitor. The gate (src/universe/sound/gate.ts) opens the audio output and hands it over.
import { createChords } from './chords.ts'
import { createDirector } from './director.ts'
import { effect } from './effects.ts'
import { createEngine, makeNoise } from './engine.ts'

/** Made as the file loads: the first press can't wait for it (research R3). */
const noise = makeNoise()
/** The fade has ended a moment before the output stands still. */
const AFTER = 0.05
/** Coming back, it opens this softly: what was fading when it stood still can't click. */
const BACK = 0.04

export interface Sound {
  /** Heard from now on, or faded out in so many seconds and then suspended. */
  audible: (on: boolean, fade: number) => void
}

export function startSound(ctx: AudioContext, loudness: number): Sound {
  const engine = createEngine(ctx, noise, loudness)
  const chords = createChords(engine)
  const director = createDirector({
    now: () => ctx.currentTime,
    ready: () => ctx.state !== 'interrupted',
    play: (name, how) => effect(engine, name, how),
    stepBack: engine.stepBack,
  })
  let rest: ReturnType<typeof setTimeout> | undefined
  let heard: boolean | undefined
  return {
    audible(on, fade) {
      // Also when nothing has changed: headphones or a phone call may have stopped it (research R5).
      // And when it has: a `suspend` on its way still reads as running.
      if (on && (on !== heard || ctx.state !== 'running')) ctx.resume().catch(() => {})
      if (on === heard) return
      // The first time too: an output opened where nothing may be heard goes straight to rest.
      heard = on
      clearTimeout(rest)
      engine.heard(on, on ? BACK : fade)
      chords.on(on)
      director.audible(on, fade)
      if (!on) rest = setTimeout(() => ctx.suspend().catch(() => {}), (fade + AFTER) * 1000)
    },
  }
}
