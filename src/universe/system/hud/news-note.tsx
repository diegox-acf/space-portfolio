// The one message for a returning visitor (feature 007, now-dom.md › The message, D-128): something
// they saw on /now has become a mission. It speaks only into a quiet flight, and is forgotten the
// moment it does. A screen reader hears it from the live region.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { now } from '../../../../content/now.ts'
import { nowSlugs, projects } from '../../../../content/index.ts'
import { motion } from '../../../../tokens/generated/tokens.ts'
import { news, readSeen, saw, told } from '../../../state/seen-now.ts'
import { announce } from '../../../ui/announcer.tsx'

function onVisibility(listener: () => void) {
  document.addEventListener('visibilitychange', listener)
  return () => document.removeEventListener('visibilitychange', listener)
}
const tabVisible = () => document.visibilityState === 'visible'

/** The message once it has been said, and how much of its time is left. For the whole visit: the HUD
 *  goes with the System, and the rest is still due when it comes back. */
let message: { text: string; left: number } | null = null

/** For tests. */
export function resetNews(): void {
  message = null
}

/** `quiet`: nothing else speaks or covers the flight. */
export function NewsNote({ quiet }: { quiet: boolean }) {
  const visible = useSyncExternalStore(onVisibility, tabVisible, () => true)
  const clear = quiet && visible
  const [shown, setShown] = useState<string | null>(null)

  useEffect(() => {
    if (!clear || message?.left === 0) return
    let since: number | null = null
    let timer = setTimeout(() => {
      if (!message) {
        // Nothing new is seen here, but what no longer exists is forgotten.
        saw([], nowSlugs)
        const found = news(now.items, projects, readSeen())
        if (!found) return
        told(found.slugs)
        announce(found.text)
        message = { text: found.text, left: motion.news.stay }
      }
      const current = message
      since = performance.now()
      setShown(current.text)
      timer = setTimeout(() => {
        current.left = 0
        since = null
        setShown(null)
      }, current.left)
    }, motion.news.wait)
    return () => {
      clearTimeout(timer)
      // Covered early: it steps back, and the rest comes after the next quiet moment.
      if (message && since !== null) {
        const left = message.left - (performance.now() - since)
        const read = motion.news.stay - left >= motion.news.enough
        message.left = read ? 0 : left
      }
      setShown(null)
    }
  }, [clear])

  return clear && shown ? (
    <p className="news-note" aria-hidden="true">
      {shown}
    </p>
  ) : null
}
