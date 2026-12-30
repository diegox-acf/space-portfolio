// What can be heard of the hero's name loop (feature 010, contracts/moments.md › zip, asteroid, crack).
// The director lets one round through for each arrival; this only says what the loop passes.
import { hear, type Report } from '../../state/sound.ts'
import { IMPACT, PULL_ORDER, redAt, ROCK_START } from '../logic/loop.ts'

const MOMENTS: readonly { at: number; what: Report }[] = [
  // The zip starts as a letter turns red, so it ends at the hole.
  ...PULL_ORDER.map((glyph, i) => ({ at: redAt(glyph), what: i ? 'letter' : 'first' }) as const),
  { at: ROCK_START, what: 'asteroid' },
  { at: IMPACT, what: 'crack' },
]

/** The loop went from `from` to `to` in this frame, maybe over its end. */
export function tellRound(from: number, to: number): void {
  for (let i = 0; i < MOMENTS.length; i++) {
    const { at, what } = MOMENTS[i]!
    if (to < from ? at > from || at <= to : at > from && at <= to) hear(what)
  }
}
