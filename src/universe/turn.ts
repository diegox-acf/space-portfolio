// S5, the turn between the hill and tonight's sky (feature 009, research R7, D-140): one number from 0
// (the hill) to 1 (the sky). Pure, so the scene, the hero's texts and the sky move as one picture.
import { skyMotion } from '../../tokens/generated/sky.ts'
import { motion } from '../../tokens/generated/tokens.ts'

/** How far everything travels, in widths of the stage: the two skies leave a gap of plain stars. */
export const TRAVEL = 1.3
/** The sign has gone at this share of the way. */
const SIGN_GONE = 0.14

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const inOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2)

/** The next number after `ms`, on the way in or out, from wherever it is. */
export function stepTurn(at: number, way: 'in' | 'out', ms: number, reduced: boolean): number {
  const { turnIn, turnOut } = skyMotion
  const whole = reduced ? motion.duration.reduced : way === 'in' ? turnIn : turnOut
  return clamp(at + (way === 'in' ? ms : -ms) / whole)
}

export interface TurnPose {
  /** How far the landing page's things have gone, in widths of the stage; the sky is TRAVEL behind. */
  slide: number
  /** How much of the depth effect is gone (D-145). */
  mix: number
  sign: number
  /** With reduced motion nothing slides: the picture fades out, changes in the middle, and is back. */
  fade: number
}

export function turnPose(at: number, reduced: boolean): TurnPose {
  if (reduced) {
    const there = at >= 0.5
    return {
      slide: there ? TRAVEL : 0,
      mix: there ? 1 : 0,
      sign: there ? 0 : 1 - 2 * at,
      fade: Math.abs(1 - 2 * at),
    }
  }
  const eased = inOut(at)
  return { slide: eased * TRAVEL, mix: eased, sign: 1 - clamp(at / SIGN_GONE), fade: 1 }
}

export interface Ground {
  width: number
  height: number
}

/**
 * The size everything is placed for (research R7). In the sky the scrollbar is gone and the stage is
 * wider by it: the picture then only grows at its right edge, so the hill doesn't move.
 */
export function groundFor(
  stage: Ground,
  before: Ground,
  inSky: boolean,
  scrollbar: number,
): Ground {
  if (!inSky || scrollbar <= 0) return stage
  if (stage.height === before.height && stage.width === before.width) return stage
  return { width: Math.max(1, stage.width - scrollbar), height: stage.height }
}
