'use client'

// Whether there is a ship cursor, and when it is fetched (contracts/pointer.md › When it exists). In
// every page's first load, so it stays small: the rocket itself is src/cursor/, fetched once the page
// has painted, and never where the main pointer is a finger (FR-008, FR-023, D-134).
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import type { Cursor } from '../cursor/index.ts'
import { afterFirstPaint } from './after-first-paint.ts'
import { cursorOn, onCursorChoice, HAS_MOUSE } from './cursor-preference.ts'

export type LoadCursor = () => Promise<{ startCursor: () => Cursor }>
const loadCursor: LoadCursor = () => import('../cursor/index.ts')

export function ShipCursor({ load = loadCursor }: { load?: LoadCursor }) {
  const running = useRef<Cursor | null>(null)
  const pathname = usePathname()

  useEffect(() => {
    const fine = window.matchMedia(HAS_MOUSE)
    // A site can't see an enlarged or recoloured pointer; these are the two hints there are (D-137).
    const needsOwn = window.matchMedia('(forced-colors: active), (prefers-contrast: more)')
    /** Ends what the last start began: the wait, a download on its way, or the rocket. */
    let end: (() => void) | null = null
    const start = () => {
      let ended = false
      const cancel = afterFirstPaint(() => {
        // Without its files, or if it can't start, the system pointer is simply there (FR-007).
        load()
          .then(({ startCursor }) => {
            if (!ended) running.current = startCursor()
          })
          .catch(() => {})
      })
      return () => {
        ended = true
        cancel()
        running.current?.stop()
        running.current = null
      }
    }
    const follow = () => {
      const wanted = fine.matches && !needsOwn.matches && cursorOn()
      if (wanted) end ??= start()
      else {
        end?.()
        end = null
      }
    }
    follow()
    fine.addEventListener('change', follow)
    needsOwn.addEventListener('change', follow)
    const unfollow = onCursorChoice(follow)
    return () => {
      fine.removeEventListener('change', follow)
      needsOwn.removeEventListener('change', follow)
      unfollow()
      end?.()
    }
  }, [load])

  // Another page is under the mouse now.
  useEffect(() => running.current?.again(), [pathname])
  return null
}
