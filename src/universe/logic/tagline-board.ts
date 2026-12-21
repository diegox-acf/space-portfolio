// The tagline's split-flap board (data-model.md › Tagline board; D-065). Pure: the board component
// asks here what each cell shows and when it flips; times come from the taglineFlap tokens.
import { motion } from '../../../tokens/generated/tokens.ts'

const F = motion.taglineFlap

/** The letters a cell flips through before it settles, as on the review page. */
export const FLIP_LETTERS = 'ABCDEFGHIJKLMNOPRSTUVWXYZ&'

/** A blank cell. */
export const BLANK = ' '

/** One cell's flips after a turn: the letters it shows in order, the last being its target. */
export type FlipStep = { cell: number; delay: number; letters: string[] }

/** The board holds as many cells as the longest phrase. */
export function boardWidth(phrases: readonly string[]): number {
  return Math.max(0, ...phrases.map((phrase) => [...phrase].length))
}

/** A phrase on the board: floor((width − length) / 2) blank cells on the left, the rest right. */
export function centred(phrase: string, width: number): string[] {
  const letters = [...phrase]
  const left = Math.max(0, Math.floor((width - letters.length) / 2))
  const right = Math.max(0, width - letters.length - left)
  return [...Array<string>(left).fill(BLANK), ...letters, ...Array<string>(right).fill(BLANK)]
}

/** The phrase after `index`, wrapping after the last. */
export function nextPhrase(index: number, count: number): number {
  return count > 0 ? (index + 1) % count : 0
}

/**
 * The flips that take the board from `from` to `to`. A cell whose letter stays the same doesn't
 * flip; a changed cell shows `flips` random letters, then its target, starting `i × stagger` ms
 * after the turn.
 */
export function flipPlan(
  from: readonly string[],
  to: readonly string[],
  random: () => number = Math.random,
): FlipStep[] {
  const steps: FlipStep[] = []
  to.forEach((target, cell) => {
    if (from[cell] === target) return
    const letters = Array.from(
      { length: F.flips },
      () => FLIP_LETTERS[Math.floor(random() * FLIP_LETTERS.length)] ?? FLIP_LETTERS[0]!,
    )
    steps.push({ cell, delay: cell * F.stagger, letters: [...letters, target] })
  })
  return steps
}
