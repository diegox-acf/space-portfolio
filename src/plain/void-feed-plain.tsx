'use client'

// Feeding the void on the plain /dev/null page (feature 006, pick P2): a small hole opens at the end
// of the field and swallows the letters, nearest first. No 3D and no canvas; the store isn't used.
import { useEffect, useRef } from 'react'
import { motion } from '../../tokens/generated/tokens.ts'
import { graphemes, inLine } from '../lib/graphemes.ts'
import { VoidFeed } from '../ui/void-feed.tsx'
import { reducedMotion } from './motion-preference.ts'

const F = motion.void.field
const EASE = motion.easing.swallow.css

/** The text as letters over the empty field, with the hole at its end. */
function lay(box: HTMLElement, text: string) {
  const layer = document.createElement('div')
  layer.className = 'void-swallow'
  layer.setAttribute('aria-hidden', 'true')
  const line = layer.appendChild(document.createElement('span'))
  line.className = 'void-letters'
  const letters = inLine(graphemes(text)).map((sign) => {
    const letter = line.appendChild(document.createElement('span'))
    letter.textContent = sign
    return letter
  })
  const hole = layer.appendChild(document.createElement('span'))
  hole.className = 'void-hole'
  box.append(layer)
  // A text longer than the field is pressed together, so all of it is seen going in.
  const press = Math.min(1, line.clientWidth / Math.max(1, line.scrollWidth))
  line.style.transform = `scaleX(${press})`
  return { layer, letters, hole, press }
}

/** Plays it; `stop` ends it at once. Resolves true when all of it was eaten. */
function swallow(box: HTMLElement, text: string): { done: Promise<boolean>; stop: () => void } {
  const { layer, letters, hole, press } = lay(box, text)
  const running: Animation[] = []
  let stopped = false
  const play = (element: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    const animation = element.animate(frames, { fill: 'both', ...options })
    running.push(animation)
    return animation.finished
  }
  const run = async () => {
    if (reducedMotion()) {
      await play(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: motion.duration.reduced })
      return
    }
    await play(hole, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], {
      duration: F.open,
      easing: motion.easing.arrive.css,
    })
    const to = hole.getBoundingClientRect()
    const step = Math.min(F.step, F.steps / letters.length)
    // All measured before the first one moves.
    const places = letters.map((letter) => letter.getBoundingClientRect())
    await Promise.all(
      letters.map((letter, i) => {
        const from = places[i]!
        const dx = (to.left + to.width / 2 - from.left - from.width / 2) / press
        const dy = to.top + to.height / 2 - from.top - from.height / 2
        return play(
          letter,
          [
            { transform: 'none' },
            {
              transform: `translate(${dx * 0.78}px, ${dy * 0.7 - 5}px) scale(1.9, 0.6)`,
              offset: 0.75,
            },
            { transform: `translate(${dx}px, ${dy}px) scale(0)` },
          ],
          { duration: F.letter, delay: (letters.length - 1 - i) * step, easing: EASE },
        )
      }),
    )
    await play(hole, [{ transform: 'scale(1)' }, { transform: 'scale(0)' }], {
      duration: F.close,
      easing: motion.easing.leave.css,
    })
  }
  const done = run()
    .catch(() => {
      // `cancel` rejects what is still playing: the visitor typed on, or left.
    })
    .then(() => {
      layer.remove()
      return true
    })
  return {
    done,
    stop: () => {
      if (stopped) return
      stopped = true
      layer.remove()
      for (const animation of running) animation.cancel()
    },
  }
}

export function VoidFeedPlain() {
  const box = useRef<HTMLDivElement>(null)
  const eating = useRef<ReturnType<typeof swallow> | null>(null)
  const stop = () => eating.current?.stop()
  useEffect(() => () => eating.current?.stop(), [])

  const feed = (text: string) => {
    if (!box.current || eating.current) return null
    const now = swallow(box.current, text)
    eating.current = now
    return now.done.finally(() => {
      eating.current = null
    })
  }
  // Typing on ends the effect: the letters would lie over what is typed.
  return (
    <div className="void-slot">
      <VoidFeed feed={feed} box={box} onTyped={stop} />
    </div>
  )
}
