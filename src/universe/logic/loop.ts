// The name loop (data-model.md › Name loop; research R10; D-055). Pure: the frame driver advances
// `t`, the overlays and the HTML letters read the state from here. Ported from the study's
// timetable; every time comes from the heroLoop tokens.
import { motion } from '../../../tokens/generated/tokens.ts'

const L = motion.heroLoop
const s = (ms: number) => ms / 1000

/** The loop's length in seconds. */
export const LOOP = s(L.total)
/** D I E G O ✦, in reading order. */
export const GLYPHS = 6
/** The ✦ first, then the letters nearest the hole. */
export const PULL_ORDER: readonly number[] = [5, 4, 3, 2, 1, 0]
/** Distance from the impact, which falls between E and G: the letters pop out from the middle. */
const FROM_IMPACT: readonly number[] = [2, 1, 0, 0, 1, 2]

export const PULL_START = s(L.readable)
export const PULL_DURATION = s(L.pullDuration)
export const PULL_END = s(L.pullEnd)
export const GONE_END = s(L.goneEnd)
export const ROCK_START = s(L.rockStart)
export const IMPACT = s(L.rockStart + L.rockRun)
export const IMPACT_RING = s(L.impactRing)
export const TRAIL_FADE = s(L.trailFade)

export type Phase = 'whole' | 'pull' | 'gone' | 'return'
export type LetterState = 'home' | 'pulled' | 'gone' | 'returning'
/** cream → sun → orange → red. */
export type ColourStep = 0 | 1 | 2 | 3

export interface LetterAt {
  state: LetterState
  /** 0–1 through the pull (eased), or through the way back. */
  progress: number
  colour: ColourStep
  /** Whether the HTML letter is hidden: its drawn copy is moving, or it is gone. */
  hidden: boolean
}

export interface LoopAt {
  t: number
  phase: Phase
  letters: LetterAt[]
}

export function phaseAt(t: number): Phase {
  if (t < PULL_START) return 'whole'
  if (t < PULL_END) return 'pull'
  if (t < GONE_END) return 'gone'
  return 'return'
}

/** When glyph `i` starts to fall, in seconds. */
export function pullStart(i: number): number {
  return PULL_START + PULL_ORDER.indexOf(i) * s(L.pullStep)
}

/** When glyph `i` pops back into the name, in seconds. */
export function landAt(i: number): number {
  return IMPACT + s(L.landDelay) + (FROM_IMPACT[i] ?? 0) * s(L.landStep)
}

/** The fall eases in: slow at the tug, fast at the horizon (the study's `tl ** 1.7`). */
const EASE = 1.7
export const fallEase = (linear: number) => linear ** EASE
/** How far a letter has fallen when it turns red. */
const RED = 0.7
/** When glyph `i` turns red, its last colour, in seconds. */
export const redAt = (i: number) => pullStart(i) + PULL_DURATION * RED ** (1 / EASE)

function colourAt(eased: number): ColourStep {
  if (eased < 0.22) return 0
  if (eased < 0.45) return 1
  if (eased < RED) return 2
  return 3
}

/** Glyph `i` at time `t`, written into `out` when given. */
export function letterAt(i: number, t: number, out?: LetterAt): LetterAt {
  const letter = out ?? { state: 'home', progress: 0, colour: 0, hidden: false }
  const start = pullStart(i)
  const land = landAt(i)
  const linear = (t - start) / PULL_DURATION
  letter.progress = 0
  letter.colour = 0
  letter.hidden = t >= start && t < land
  if (!letter.hidden) letter.state = 'home'
  else if (linear < 1) {
    letter.state = 'pulled'
    letter.progress = fallEase(linear)
    letter.colour = colourAt(letter.progress)
  } else if (t < ROCK_START) {
    letter.state = 'gone'
    letter.colour = 3
  } else {
    letter.state = 'returning'
    letter.progress = (t - ROCK_START) / (land - ROCK_START)
  }
  return letter
}

/** The whole loop at time `t`, written into `out` when given (no allocation per frame). */
export function loopAt(t: number, out?: LoopAt): LoopAt {
  const state = out ?? {
    t: 0,
    phase: 'whole',
    letters: Array.from({ length: GLYPHS }, () => letterAt(0, 0)),
  }
  state.t = t
  state.phase = phaseAt(t)
  for (let i = 0; i < GLYPHS; i++) letterAt(i, t, state.letters[i])
  return state
}

/** The pull speed-up runs the loop 1–1.6 times faster (data-model.md › Name loop `timeScale`). */
export const TIME_SCALE_MAX = 1.6

/** `t` after `delta` seconds at `timeScale`, wrapped into the loop. */
export function advanceLoop(t: number, delta: number, timeScale: number): number {
  const scale = Math.min(TIME_SCALE_MAX, Math.max(1, timeScale))
  return (t + delta * scale) % LOOP
}
