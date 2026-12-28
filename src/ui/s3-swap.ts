// The S3 poster swap (motion.md; contracts/view-switching.md › Transitions): the current poster
// slides off, the change happens (a view switch or a client-side navigation), then the next poster
// slides in. Under reduced motion it is a 250 ms fade (two halves), with nothing moving.
import { motion } from '../../tokens/generated/tokens.ts'

/** The poster: the parts that swap, the flight's and the sky's controls and the card included. The grain and the skip
    link stay. */
const POSTER = '.site-header, main, .site-footer, .universe-layer, .flight-hud, .sky-hud'
/** How far a poster slides, as a share of its width. */
const SLIDE = '6%'

/** The easings S3 uses; each has a CSS curve, so a token losing it fails the type check. */
const easing = (name: 'leave' | 'slide' | 'linear') => motion.easing[name].css

type Change = () => void | Promise<void>
type Options = { reduced: boolean; onChanged?: () => void }

let running = 0
/** A poster swap is on, whoever asked for it: the terminal waits (feature 005, O4). */
export const swapping = () => running > 0

function parts(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(POSTER)].filter(
    (element) => typeof element.animate === 'function',
  )
}

function play(elements: HTMLElement[], keyframes: Keyframe[], options: KeyframeAnimationOptions) {
  const animations = elements.map((element) => element.animate(keyframes, options))
  return {
    animations,
    finished: Promise.all(animations.map((animation) => animation.finished.catch(() => null))),
  }
}

/**
 * Plays S3 around `change`. `onChanged` runs as soon as the change has been made (before the next
 * poster has finished arriving), so focus and announcements don't wait for the animation. Resolves
 * once the next poster is in place; rejects with `change`'s error after the poster is back.
 */
export async function s3Swap(change: Change, options: Options): Promise<void> {
  running++
  try {
    await swap(change, options)
  } finally {
    running--
  }
}

async function swap(change: Change, { reduced, onChanged }: Options): Promise<void> {
  const half = (reduced ? motion.duration.reduced : motion.duration.scene) / 2
  const shown: Keyframe = reduced ? { opacity: 1 } : { opacity: 1, transform: 'translateX(0)' }
  const off: Keyframe = reduced
    ? { opacity: 0 }
    : { opacity: 0, transform: `translateX(calc(${SLIDE} * -1))` }
  const coming: Keyframe = reduced
    ? { opacity: 0 }
    : { opacity: 0, transform: `translateX(${SLIDE})` }

  // The old poster leaves and stays off until the change is made.
  const leaving = play(parts(), [shown, off], {
    duration: half,
    easing: reduced ? easing('linear') : easing('leave'),
    fill: 'forwards',
  })
  await leaving.finished
  let failed = false
  try {
    await change()
  } catch (error) {
    failed = true
    throw error
  } finally {
    // Queried again: a navigation replaces main. Elements that stay (the header on a view switch)
    // get the arrival here and lose the leave on the next line, in the same task, so no frame shows
    // them unmoved.
    const arriving = play(parts(), [coming, shown], {
      duration: half,
      easing: reduced ? easing('linear') : easing('slide'),
    })
    for (const animation of leaving.animations) animation.cancel()
    if (!failed) onChanged?.()
    await arriving.finished
  }
}
