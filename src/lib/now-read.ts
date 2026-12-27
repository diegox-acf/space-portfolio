// What reading a place says about /now (feature 007, FR-024), one rule for the card, the page and the
// terminal. It holds the content, so the plain pages call it on the server.
import { nowItems, nowSlugs, shippedFrom } from '../../content/index.ts'
import type { NowRead } from '../state/seen-now.ts'

const PROJECT = '/projects/'

export function nowRead(path: string): NowRead | null {
  if (path === '/now') return { saw: nowItems.map((item) => item.slug), known: nowSlugs }
  if (!path.startsWith(PROJECT)) return null
  const slugs = shippedFrom(path.slice(PROJECT.length)).map((item) => item.slug)
  return slugs.length > 0 ? { told: slugs } : null
}
