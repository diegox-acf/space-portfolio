import { motion } from '../../../tokens/generated/tokens.ts'

// S2, the iris (feature 006, D-117; trap.md › S2): a circle closes on the black hole, the picture stays
// closed for the words, and it opens again on the ship, back beside Earth. Under reduced motion it
// fades instead. Pure; the driver paints it.

const T = motion.trap

export type IrisStage = 'close' | 'hold' | 'open' | 'done'

export interface IrisRun {
  calm: boolean
  stage: IrisStage
  /** Milliseconds into the stage. */
  elapsed: number
}

/** `closed`: nothing shows, so the ship can be sent home. `opens`: the words have been read. */
export type IrisEvent = 'closed' | 'opens' | 'done'

export const createIris = (calm: boolean): IrisRun => ({ calm, stage: 'close', elapsed: 0 })

const lengthOf = ({ calm, stage }: IrisRun) =>
  stage === 'hold' ? T.hold : calm ? T.calm : stage === 'close' ? T.close : T.open

/** Advances it by `ms`, one stage at a time, so each one is drawn even after a very long frame. */
export function stepIris(run: IrisRun, ms: number): IrisEvent | null {
  if (run.stage === 'done') return null
  run.elapsed += ms
  const length = lengthOf(run)
  if (run.elapsed < length) return null
  run.elapsed = 0
  if (run.stage === 'close') {
    run.stage = 'hold'
    return 'closed'
  }
  if (run.stage === 'hold') {
    run.stage = 'open'
    return 'opens'
  }
  run.stage = 'done'
  return 'done'
}

/** How open the circle is, 0 closed to 1 past the corners: faster and faster, then slower and slower. */
export function openness(run: IrisRun): number {
  const { stage } = run
  if (stage === 'done') return 1
  if (stage === 'hold') return 0
  const p = Math.min(1, run.elapsed / lengthOf(run))
  // The fade under reduced motion runs evenly.
  if (run.calm) return stage === 'close' ? 1 - p : p
  return 1 - Math.pow(stage === 'close' ? p : 1 - p, 3)
}
