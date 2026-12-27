// Which things from /now this device has seen (feature 007, data-model.md › Seen items): only their
// slugs, never sent, and forgotten once the visitor knows what became of them. In every plain page
// that uses it, so it holds no content.

export const NOW_KEY = 'sp:now'

/** What reading a place means: items seen (of all there are), or items whose mission is now known. */
export type NowRead =
  { saw: readonly string[]; known: readonly string[] } | { told: readonly string[] }

/** Blocked storage: the list lives here for the visit, with no error. */
let memory: readonly string[] | null = null

/** Anything but a JSON list of strings reads as nothing seen. */
export function readSeen(): readonly string[] {
  if (memory) return memory
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(NOW_KEY) ?? '[]')
    return Array.isArray(parsed) && parsed.every((slug) => typeof slug === 'string') ? parsed : []
  } catch {
    return []
  }
}

function write(before: readonly string[], next: readonly string[]): void {
  if (next.length === before.length && next.every((slug, i) => slug === before[i])) return
  try {
    if (next.length > 0) localStorage.setItem(NOW_KEY, JSON.stringify(next))
    else localStorage.removeItem(NOW_KEY)
    memory = null
  } catch {
    memory = next
  }
}

/** `/now` was read: its items join the list, and what no longer exists (not in `known`) leaves it. */
export function saw(visible: readonly string[], known: readonly string[]): void {
  const seen = readSeen()
  write(seen, [...new Set([...seen.filter((slug) => known.includes(slug)), ...visible])])
}

/** The visitor knows what became of these: forgotten. */
export function told(slugs: readonly string[]): void {
  const seen = readSeen()
  write(
    seen,
    seen.filter((slug) => !slugs.includes(slug)),
  )
}

export function record(read: NowRead | null): void {
  if (!read) return
  if ('saw' in read) saw(read.saw, read.known)
  else told(read.told)
}

export interface News {
  text: string
  /** What to forget once it has been said. */
  slugs: string[]
}

/** The message for a returning visitor, or none. `projects`: newest first. */
export function news(
  items: readonly { slug: string; graduatedTo?: string | undefined }[],
  projects: readonly { slug: string; title: string }[],
  seen: readonly string[],
): News | null {
  const shipped = items.filter((item) => item.graduatedTo && seen.includes(item.slug))
  const [newest, ...others] = projects.filter((project) =>
    shipped.some((item) => item.graduatedTo === project.slug),
  )
  if (!newest) return null
  const more =
    others.length > 0
      ? ` ${others.length} more ${others.length === 1 ? 'has' : 'have'} shipped too.`
      : ''
  return {
    text: `New mission: ${newest.title} was on /now last time you were here.${more}`,
    slugs: shipped.map((item) => item.slug),
  }
}

/** For tests: forget the in-memory copy. */
export function resetSeenMemory(): void {
  memory = null
}
