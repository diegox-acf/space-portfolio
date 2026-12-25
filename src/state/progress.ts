// The loading screen's numbers (data-model.md › Loading progress). Pure, and in the plain bundle:
// the loading screen shows before the universe chunk exists.
import { motion } from '../../tokens/generated/tokens.ts'
import type { LoadProgress } from './universe-types.ts'

export interface ProgressInput extends LoadProgress {
  firstFrame: boolean
}

export type Countdown = 'T–03' | 'T–02' | 'T–01' | 'T–00'

export const SEGMENTS = 12
const BYTE_SEGMENTS = SEGMENTS - 1

/** 0–11: the segments the download has earned. Milestones without a manifest. */
function earned({ manifest, bytesRead, bytesTotal, codeLoaded }: LoadProgress): number {
  if (codeLoaded) return BYTE_SEGMENTS
  if (manifest === 'reading') return 0
  // No manifest (pnpm dev), or one that lists nothing: the finished device check is one segment.
  if (manifest === 'missing' || bytesTotal <= 0) return 1
  return Math.min(BYTE_SEGMENTS, Math.floor((BYTE_SEGMENTS * bytesRead) / bytesTotal))
}

/** 0–1: the share of the universe's code that has arrived, for the countdown. */
function loaded(input: LoadProgress): number {
  if (input.manifest === 'listed' && input.bytesTotal > 0 && !input.codeLoaded)
    return Math.min(1, input.bytesRead / input.bytesTotal)
  return earned(input) / BYTE_SEGMENTS
}

/** 0–100: the count on "Entering…" (feature 004). */
export function percent(input: LoadProgress): number {
  return Math.floor(loaded(input) * 100)
}

/** 0–12 lit segments: 11 follow the bytes, the twelfth is the first frame. */
export function segments(input: ProgressInput): number {
  return earned(input) + (input.firstFrame ? 1 : 0)
}

/** T–03 below a third, T–02 below two thirds, T–01 until the first frame, then T–00. */
export function countdown(input: ProgressInput): Countdown {
  if (input.firstFrame) return 'T–00'
  const share = loaded(input)
  if (share < 1 / 3) return 'T–03'
  if (share < 2 / 3) return 'T–02'
  return 'T–01'
}

/** "continue in plain view" shows once `plainOffer` has passed since loading began (D-058). */
export function offerShown(elapsedMs: number): boolean {
  return elapsedMs >= motion.plainOffer
}
