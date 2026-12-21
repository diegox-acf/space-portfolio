// The tagline's split-flap board (D-065; data-model.md › Tagline board; hero-dom.md › Tagline).
// The frame driver advances it, so it pauses with the scene and resumes on the phrase it showed.
// It builds its cells in the hero's empty board container, again whenever the hero is replaced
// (another route and back), the way the name loop finds the wordmark.
import { profile } from '../../../content/profile.ts'
import { motion } from '../../../tokens/generated/tokens.ts'
import { boardWidth, centred, flipPlan, nextPhrase, type FlipStep } from '../logic/tagline-board.ts'

const F = motion.taglineFlap
const easing = (name: string) => motion.easing[name as keyof typeof motion.easing]?.css ?? 'linear'
// The fold holds its last frame until the unfold starts, so the old letter never flashes back.
const FOLD = { duration: F.half, easing: easing(F.fold), fill: 'forwards' as const }
const UNFOLD = { duration: F.half, easing: easing(F.unfold) }
const FOLD_KEYS = [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }]
const UNFOLD_KEYS = [{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }]

/** A cell's progress through its flips: how many folds started, how many letters shown. */
interface Flip extends FlipStep {
  folds: number
  shown: number
}

export interface TaglineBoard {
  /** One frame: `delta` in seconds; `active` is false under reduced motion (the first phrase). */
  frame: (delta: number, active: boolean) => void
  /** Back to the first phrase, as after reduced motion is turned off. */
  reset: () => void
  dispose: () => void
}

export function createTaglineBoard(
  { lead, phrases }: { lead: string; phrases: readonly string[] } = profile.tagline,
): TaglineBoard {
  const width = boardWidth(phrases)
  let container: HTMLElement | null = null
  let cells: HTMLElement[] = []
  let shown: string[] = centred(phrases[0] ?? '', width)
  let time = 0
  let turn = 0
  let turnAt = 0
  let flips: Flip[] = []
  // Each cell's fold, held until its unfold starts or the flip settles.
  const holding = new Map<number, Animation>()
  const unfold = (cell: number) => {
    holding.get(cell)?.cancel()
    holding.delete(cell)
  }
  const settle = () => {
    for (const fold of holding.values()) fold.cancel()
    holding.clear()
  }

  const write = (cell: number, letter: string) => {
    const element = cells[cell]
    if (!element) return
    element.textContent = letter
    element.dataset.cell = letter
  }

  /**
   * Builds the lead and one row of cells in the hero's board container, if it is new. React
   * renders that container empty and never updates it, so the cells are the board's own. The
   * universe loads after hydration, so React never sees them. While no hero is on the page (other
   * routes) this is one selector lookup per frame, and the driver pauses with the stage hidden.
   */
  const ensure = () => {
    if (container?.isConnected) return
    container = document.querySelector<HTMLElement>('.hero .tagline-board')
    cells = []
    holding.clear()
    if (!container) return
    const leadElement = document.createElement('span')
    leadElement.className = 'tagline-board-lead'
    // On its own line above the board, so no "·" (D-067).
    leadElement.textContent = lead
    const row = document.createElement('span')
    row.className = 'tagline-cells'
    // The letters' size depends on how many cells share the row (globals.css › .tagline-cells).
    row.style.setProperty('--cells', String(width))
    cells = Array.from({ length: width }, () => {
      const cell = document.createElement('span')
      cell.className = 'tagline-cell'
      row.append(cell)
      return cell
    })
    container.replaceChildren(leadElement, row)
    // A new hero shows the letters the board holds now; flips in progress finish on their target.
    for (const flip of flips) shown[flip.cell] = flip.letters.at(-1)!
    flips = []
    shown.forEach((letter, cell) => write(cell, letter))
  }

  /** Shows `phrase` at once, with no flips. */
  const showStill = (phrase: number) => {
    settle()
    flips = []
    shown = centred(phrases[phrase] ?? '', width)
    shown.forEach((letter, cell) => write(cell, letter))
  }

  const step = (flip: Flip, elapsed: number) => {
    const element = cells[flip.cell]
    const into = elapsed - flip.delay
    // Shown letter j folds away at j × 2·half and the next unfolds at j × 2·half + half.
    const folds = Math.min(flip.letters.length, Math.max(0, Math.floor(into / (2 * F.half)) + 1))
    const letters = Math.min(
      flip.letters.length,
      Math.max(0, Math.floor((into - F.half) / (2 * F.half)) + 1),
    )
    if (into >= 0 && folds > flip.folds && folds > letters && element) {
      unfold(flip.cell)
      holding.set(flip.cell, element.animate(FOLD_KEYS, FOLD))
    }
    flip.folds = folds
    if (letters > flip.shown) {
      write(flip.cell, flip.letters[letters - 1]!)
      unfold(flip.cell)
      element?.animate(UNFOLD_KEYS, UNFOLD)
      flip.shown = letters
    }
  }

  return {
    frame: (delta, active) => {
      ensure()
      if (!active) {
        if (time !== 0 || turn !== 0 || flips.length > 0) {
          time = turn = turnAt = 0
          showStill(0)
        }
        return
      }
      time += delta * 1000
      if (phrases.length > 1 && time - turnAt >= F.hold) {
        turnAt += F.hold * Math.floor((time - turnAt) / F.hold)
        // Flips still running settle on their targets before the next turn starts.
        settle()
        for (const flip of flips) write(flip.cell, flip.letters.at(-1)!)
        turn = nextPhrase(turn, phrases.length)
        const target = centred(phrases[turn]!, width)
        flips = flipPlan(shown, target).map((plan) => ({ ...plan, folds: 0, shown: 0 }))
        shown = target
      }
      const elapsed = time - turnAt
      for (const flip of flips) step(flip, elapsed)
      flips = flips.filter((flip) => flip.shown < flip.letters.length)
    },
    reset: () => {
      time = turn = turnAt = 0
      showStill(0)
    },
    dispose: () => {
      settle()
      container?.replaceChildren()
      container = null
      cells = []
    },
  }
}
