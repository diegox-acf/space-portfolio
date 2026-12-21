// The tagline's typewriter (data-model.md › Typed line; D-070). Pure: the typed line asks here
// what text shows during a turn; times come from the taglineType tokens.
import { motion } from '../../../tokens/generated/tokens.ts'

const T = motion.taglineType

/** One change of the shown text: from `at` ms after the hold ends, `text` shows. */
export type TypeStep = { at: number; text: string }

/** The typed line is as wide as the longest phrase, in letters (the font is monospace). */
export function typeWidth(phrases: readonly string[]): number {
  return Math.max(0, ...phrases.map((phrase) => [...phrase].length))
}

/** The phrase after `index`, wrapping after the last. */
export function nextPhrase(index: number, count: number): number {
  return count > 0 ? (index + 1) % count : 0
}

/**
 * The steps that take the line from `from` to `to`: the old phrase is erased from the end, one
 * letter every `erase` ms; after `pause` ms the new one is typed, `type` ms a letter plus a random
 * 0 to `jitter` ms. Times count from the end of the hold.
 */
export function turnPlan(from: string, to: string, random: () => number = Math.random): TypeStep[] {
  const old = [...from]
  const next = [...to]
  const steps: TypeStep[] = []
  let at = 0
  for (let left = old.length - 1; left >= 0; left--) {
    at += T.erase
    steps.push({ at, text: old.slice(0, left).join('') })
  }
  at += T.pause
  for (let shown = 1; shown <= next.length; shown++) {
    // The first letter lands when the pause ends; each later one after its own beat.
    if (shown > 1) at += T.type + Math.round(random() * T.jitter)
    steps.push({ at, text: next.slice(0, shown).join('') })
  }
  return steps.length > 0 && steps[0]!.at > 0 ? [{ at: 0, text: from }, ...steps] : steps
}

/** How long a turn takes, in ms after the hold. */
export function turnLength(plan: readonly TypeStep[]): number {
  return plan.at(-1)?.at ?? 0
}

/** The text a turn shows `elapsed` ms after the hold ended. */
export function textAt(plan: readonly TypeStep[], elapsed: number): string {
  let text = plan[0]?.text ?? ''
  for (const step of plan) {
    if (step.at > elapsed) break
    text = step.text
  }
  return text
}
