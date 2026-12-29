// The sounds themselves (feature 010, contracts/moments.md): the listening page's E1, paper and stamps
// (D-146), with its exact numbers. The trips, the turn and the breath are the ones it didn't have
// (research R8). Each plays through its own level, so the loud moments stay close to the small ones.
import type { Warp } from '../state/journey-store.ts'
import { skyMotion } from '../../tokens/generated/sky.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import type { Engine, Voice } from './engine.ts'

const D = motion.duration
const seconds = (ms: number) => ms / 1000
const FLASH = seconds(D.warpFlash)

/** How long a warp takes, in seconds (universe/logic/warp.ts has the same tokens). */
export const warpLength = (direction: Warp['direction']) =>
  seconds(direction === 'out' ? D.warp : direction === 'back' ? D.warpReturn : D.trip)

export interface How {
  /** A warp's length in seconds. */
  length?: number
  /** Reduced motion, or a crossfade (FR-014). */
  calm?: boolean
  /** Seconds until a landing's thump. */
  wait?: number
  /** The turn back to the hill. */
  back?: boolean
}

/** Never twice quite the same (FR-012). */
const vary = () => 0.88 + Math.random() * 0.24

const press = (v: Voice, at = 0) => {
  v.hiss(at, { filter: 'lowpass', f: 1100, to: 260, fall: 0.08, loud: 0.6 })
  v.tone(at, { f: 190, to: 85, fall: 0.1, loud: 0.4 })
  v.hiss(at + 0.07, { filter: 'highpass', f: 3200, fall: 0.035, loud: 0.05 })
}

/** One soft breath of air instead of a movement. */
const breath = (v: Voice, loud: number) => {
  const length = seconds(D.reduced)
  v.hiss(0, { f: 700, to: 1500, q: 0.9, rise: length * 0.4, fall: length * 0.6, loud })
}

/** Rising air over a deep rumble, loudest at the flash; then it falls away behind. */
const whoosh = (v: Voice, { length = seconds(D.warp), calm }: How) => {
  if (calm) return breath(v, 0.6)
  const s = (length - FLASH) / (seconds(D.warp) - FLASH)
  v.hiss(0, { f: 240, to: 2700, q: 0.8, rise: 2.35 * s, fall: 0.75, loud: 0.55 })
  v.hiss(0, { filter: 'lowpass', deep: true, f: 160, to: 420, rise: 1.9 * s, fall: 1.1, loud: 0.7 })
  v.tone(0, { wave: 'triangle', f: 62, to: 196, rise: 2.3 * s, fall: 0.6, loud: 0.2 })
  v.hiss(2.5 * s, { filter: 'lowpass', f: 1500, to: 200, fall: 0.7, loud: 0.4, far: 0.3 })
}

const SOUNDS = {
  press: [0.9, (v) => press(v)],
  launch: [0.5, whoosh],
  trip: [0.5, whoosh],
  turn: [
    0.6,
    (v, { calm, back }) => {
      if (calm) return breath(v, 0.5)
      const length = seconds(back ? skyMotion.turnOut : skyMotion.turnIn)
      const [f, to, loud] = back ? [2300, 700, 0.32] : [700, 2300, 0.28]
      v.hiss(0, { f, to, q: 0.9, rise: length * 0.55, fall: length * 0.45, loud })
    },
  ],
  land: [
    0.6,
    (v, { wait = 0 }) => {
      v.tone(wait, { f: 150, to: 52, fall: 0.42, loud: 0.75 })
      v.hiss(wait, { filter: 'lowpass', f: 620, to: 160, fall: 0.24, loud: 0.55 })
      for (const [i, f] of [659.3, 987.8, 1318.5].entries())
        v.tone(wait + 0.3 + i * 0.07, { f, fall: 1.3 - i * 0.25, loud: 0.13 - i * 0.03, far: 0.5 })
    },
  ],
  cardOpen: [
    0.75,
    (v) => {
      v.hiss(0, { f: 1000, to: 3600, q: 1.1, rise: 0.09, fall: 0.12, loud: 0.4 })
      v.hiss(0.2, { filter: 'lowpass', f: 1500, fall: 0.04, loud: 0.4 })
      v.tone(0.2, { f: 230, to: 140, fall: 0.06, loud: 0.2 })
    },
  ],
  cardClose: [
    0.95,
    (v) => {
      v.hiss(0, { f: 3300, to: 850, q: 1.1, rise: 0.05, fall: 0.15, loud: 0.36 })
      v.hiss(0.17, { filter: 'lowpass', f: 1000, fall: 0.04, loud: 0.34 })
    },
  ],
  key: [
    1.5,
    (v) => {
      const k = vary()
      v.hiss(0, { f: 2400 * k, q: 2, fall: 0.016, loud: 0.75 })
      v.tone(0, { wave: 'square', f: 880 * k, fall: 0.01, loud: 0.05 })
      v.hiss(0.028, { f: 1700 * k, q: 2, fall: 0.012, loud: 0.36 })
    },
  ],
  switch: [
    1.1,
    (v) => {
      v.hiss(0, { f: 1500, fall: 0.03, loud: 0.8 })
      v.tone(0, { f: 270, to: 120, fall: 0.05, loud: 0.34 })
      v.hiss(0.045, { f: 2700, fall: 0.02, loud: 0.45 })
    },
  ],
  hum: [
    0.05,
    (v) => {
      const mains = [
        [100, 1],
        [200, 0.55],
        [300, 0.3],
        [700, 0.05],
      ] as const
      for (const [f, loud] of mains) v.tone(0, { f, rise: 0.4, loud })
    },
  ],
  zip: [
    0.9,
    (v) => {
      const k = vary()
      v.hiss(0, { f: 3900 * k, to: 480, q: 3, rise: 0.012, fall: 0.24, loud: 0.6 })
      v.tone(0, { wave: 'triangle', f: 980 * k, to: 120, fall: 0.24, loud: 0.13 })
    },
  ],
  asteroid: [0.55, (v) => v.hiss(0, { f: 420, to: 2100, q: 1.2, rise: 0.5, fall: 0.2, loud: 0.5 })],
  crack: [
    0.55,
    (v) => {
      for (const [i, at] of [0, 0.035, 0.08, 0.15].entries())
        v.hiss(at, {
          filter: i ? 'bandpass' : 'highpass',
          f: 1300 + i * 900,
          fall: 0.09 - i * 0.015,
          loud: 0.5 - i * 0.1,
          far: 0.15,
        })
    },
  ],
  trap: [
    0.48,
    (v, { calm }) => {
      // Held where the study's passed by, so a little lower: it is as loud as it was there.
      const soft = calm ? 0.35 : 0.7
      const low = { filter: 'lowpass', deep: true, f: 130, to: 420 } as const
      v.hiss(0, { ...low, rise: 2.6, loud: soft })
      v.tone(0, { wave: 'triangle', f: 196, to: 82, rise: 2.4, loud: 0.16 * soft })
    },
  ],
  collected: [
    0.48,
    (v) => {
      for (const [i, f] of [622, 466, 311].entries()) {
        v.tone(i * 0.15, { wave: 'triangle', f, fall: 0.1, loud: 0.34 })
        v.hiss(i * 0.15, { f: f * 3, fall: 0.02, loud: 0.3 })
      }
      press(v, 0.55)
    },
  ],
} satisfies Record<string, readonly [level: number, play: (v: Voice, how: How) => void]>

/** data-model.md › Moment.name. */
export type Name = keyof typeof SOUNDS
export const NAMES = Object.keys(SOUNDS) as Name[]

export function effect(engine: Engine, name: Name, how: How = {}): Voice {
  const [level, play] = SOUNDS[name]
  const voice = engine.voice(level)
  play(voice, how)
  return voice
}
