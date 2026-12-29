// The background (feature 010, D-146): the listening page's A2, four slow chords that melt into each
// other. It is planned a little ahead, on the output's own clock: while that is suspended it stands still.
import { gain, type Engine } from './engine.ts'

const CHORDS = [
  [110, 261.6, 329.6, 493.9],
  [87.3, 220, 329.6, 392],
  [130.8, 196, 293.7, 493.9],
  [82.4, 196, 293.7, 369.9],
]
/** Seconds from one chord to the next; each takes 4 more to fade under it. */
export const EACH = 13
const OVERLAP = 4
/** Planned so far ahead, and looked after this often (ms): a busy page can't make a gap. */
const AHEAD = 30
const EVERY = 5000

export function createChords({ ctx, bed, echo }: Engine) {
  const level = gain(ctx, 0, bed)
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'
  soft.frequency.value = 1150
  soft.Q.value = 0.5
  const far = gain(ctx, 0, echo)
  soft.connect(level)
  soft.connect(far)
  let next = 0
  let count = 0
  let timer: ReturnType<typeof setInterval> | undefined

  const plan = () => {
    next = Math.max(next, ctx.currentTime + 0.05)
    for (; next < ctx.currentTime + AHEAD; next += EACH) {
      const end = next + EACH + OVERLAP
      for (const f of CHORDS[count % CHORDS.length]!)
        for (const detune of [-5, 5]) {
          const loud = f < 140 ? 0.075 : 0.042
          const shape = gain(ctx, 0, soft)
          shape.gain.setValueAtTime(0, next)
          // The first one is there sooner.
          shape.gain.linearRampToValueAtTime(loud, next + (count ? 5 : 2))
          shape.gain.setValueAtTime(loud, next + EACH - 1)
          shape.gain.linearRampToValueAtTime(0, end)
          const source = ctx.createOscillator()
          source.type = 'triangle'
          source.frequency.value = f
          source.detune.value = detune
          source.connect(shape)
          source.onended = () => shape.disconnect()
          source.start(next)
          source.stop(end + 0.1)
        }
      count++
    }
  }

  return {
    /** Fades in, or out. */
    on(on: boolean) {
      clearInterval(timer)
      const now = ctx.currentTime
      level.gain.setTargetAtTime(on ? 0.23 : 0, now, on ? 0.7 : 0.25)
      far.gain.setTargetAtTime(on ? 0.35 : 0, now, on ? 0.7 : 0.25)
      if (!on) return
      plan()
      timer = setInterval(plan, EVERY)
    },
  }
}
