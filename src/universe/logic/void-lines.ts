// The stream around the black hole (feature 006, data-model.md › Void line; pick V2): which text comes
// next, when, and where it drifts in. Pure; system/void-words.ts draws it.
import type { DevNullEntry } from '../../../content/schema.ts'
import { motion } from '../../../tokens/generated/tokens.ts'

const W = motion.void.words

/** The content's lines, then what each abandoned project left behind; nothing twice. */
export function voidLines(feed: readonly string[], fell: readonly DevNullEntry[]): string[] {
  const left = fell.flatMap(({ name, lastCommit }) => (lastCommit ? [name, lastCommit] : [name]))
  return [...new Set([...feed, ...left])]
}

/** A line on its way in. */
export interface Word {
  /** Which line, or −1 for a free place. */
  line: number
  /** It drifts in from the right (1) or the left (−1). */
  side: 1 | -1
  /** How far above (−) or below the hole, in shares of the disk's radius. */
  up: number
  /** Seconds since it appeared. */
  t: number
}

/** The study's heights, in turn: around the disk, never across the hole. */
const HEIGHTS = [-1.05, -0.62, 0.72, -0.82, 0.95] as const

export interface Stream {
  words: Word[]
  next: number
  /** Seconds until the next one. */
  wait: number
}

const place = (word: Word, n: number, lines: number) => {
  word.line = lines > 0 ? n % lines : -1
  word.side = n % 2 ? 1 : -1
  word.up = HEIGHTS[n % HEIGHTS.length]!
  word.t = 0
}

/** `room`: how many are on screen at once. */
export const createStream = (room: number): Stream => ({
  words: Array.from({ length: room }, () => ({ line: -1, side: -1, up: 0, t: 0 })),
  next: 0,
  wait: 0,
})

/** How long a line of `signs` signs lasts, in seconds. */
export const wordTime = (signs: number) =>
  (W.drift + W.fall + W.step * Math.max(0, signs - 1)) / 1000

/** Advances the stream: lines that are gone make room, and a new one starts every 1.5 s. */
export function stepStream(stream: Stream, seconds: number, signs: readonly number[]): void {
  let free: Word | null = null
  for (const word of stream.words) {
    if (word.line >= 0) {
      word.t += seconds
      if (word.t >= wordTime(signs[word.line] ?? 0)) word.line = -1
    }
    if (word.line < 0) free ??= word
  }
  stream.wait -= seconds
  if (stream.wait > 0 || !free || signs.length === 0) return
  place(free, stream.next++, signs.length)
  stream.wait = W.every / 1000
}

/** Under reduced motion they stand still around the disk: the first lines, one at each height. */
export function stillStream(stream: Stream, lines: number): void {
  stream.words.forEach((word, i) => place(word, i, i < lines ? lines : 0))
  stream.next = stream.words.length
  stream.wait = 0
}

/** The share of its way in that a line still has to drift at `t`: 1 at first, 0 when it breaks up. */
export function driftLeft(t: number): number {
  const u = Math.min(1, (t * 1000) / W.drift)
  return 1 - 0.9 * u * u * (3 - 2 * u) - 0.1 * u
}

/** How far sign `i` has fallen, 0…1; below 0 it still drifts with its line. */
export const fallen = (t: number, i: number) => (t * 1000 - W.drift - i * W.step) / W.fall
