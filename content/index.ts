// What pages import: content in the order data-model.md › Order defines, plus lookups.
// Schema types come in with `import type`, so no zod code runs here (safe for the browser later).
import { colophon } from './colophon.ts'
import { devNull } from './dev-null.ts'
import { experiments as allExperiments } from './experiments.ts'
import { extras as allExtras } from './extras.ts'
import { now } from './now.ts'
import { profile } from './profile.ts'
import { projects as allProjects } from './projects.ts'
import { roles as allRoles } from './roles.ts'
import type { NowItem, Profile, Project, StackItem } from './schema.ts'
import { site } from './site.ts'
import { stack as allStack } from './stack.ts'
import { voidFeed } from './void-feed.ts'

type SortKey = string | number

/** A month, year or bracketed placeholder as a comparable string: `[2024-04]` → `2024-04`. */
const sortValue = (key: SortKey) => String(key).replace(/^\[(.*)\]$/, '$1')

/** Newest first; equal dates are ordered by title. Returns a new list. */
export function newestFirst<T extends { title: string }>(
  items: readonly T[],
  key: (item: T) => SortKey,
): T[] {
  return [...items].sort((a, b) => {
    const byDate = sortValue(key(b)).localeCompare(sortValue(key(a)))
    return byDate !== 0 ? byDate : a.title.localeCompare(b.title)
  })
}

const CATEGORY_ORDER: StackItem['category'][] = [
  'language',
  'frontend',
  'backend',
  'infra',
  'data',
  'tool',
]
const TIER_ORDER: StackItem['tier'][] = ['core', 'regular', 'occasional']

/** By category, then tier (core, regular, occasional), then name. */
export function sortStack(items: readonly StackItem[]): StackItem[] {
  return [...items].sort(
    (a, b) =>
      CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) ||
      TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) ||
      a.name.localeCompare(b.name),
  )
}

/** Now items as written; one that graduated into a project is hidden. */
export function visibleNow(items: readonly NowItem[]): NowItem[] {
  return items.filter((item) => item.graduatedTo === undefined)
}

/** What a project was on /now, earliest start first; most projects never were (feature 007). */
export function shippedFrom(project: string, items: readonly NowItem[] = now.items): NowItem[] {
  return items
    .filter((item) => item.graduatedTo === project)
    .sort((a, b) => sortValue(a.started).localeCompare(sortValue(b.started)))
}

/** The item after `slug`; the last one leads back to the first. */
export function nextIn<T extends { slug: string }>(
  items: readonly T[],
  slug: string,
): T | undefined {
  const index = items.findIndex((item) => item.slug === slug)
  if (index === -1 || items.length < 2) return undefined
  return items[(index + 1) % items.length]
}

export const projects = newestFirst(allProjects, (p) => p.date)
export const experiments = newestFirst(allExperiments, (e) => e.year)
export const roles = newestFirst(allRoles, (r) => r.start)
export const extras = newestFirst(allExtras, (e) => e.date)
export const stack = sortStack(allStack)
export const coreStack = stack.filter((item) => item.tier === 'core')
export const nowItems = visibleNow(now.items)
/** Shipped items too. */
export const nowSlugs = now.items.map((item) => item.slug)
export const nowUpdatedAt = now.updatedAt

export { colophon, devNull, profile, site, voidFeed }

type Tagline = Profile['tagline']

/** The still line, `lead · first phrase`: the plain hero, page descriptions, link previews (D-065). */
export function taglineLine(tagline: Tagline = profile.tagline): string {
  return `${tagline.lead} · ${tagline.phrases[0] ?? ''}`
}

/** The full line, `lead · every phrase`: the About section (D-066). */
export function taglineFull(tagline: Tagline = profile.tagline): string {
  return [tagline.lead, ...tagline.phrases].join(' · ')
}

/** What screen readers hear in the universe hero: the lead and every phrase, once. */
export function taglineSpoken(tagline: Tagline = profile.tagline): string {
  return `${tagline.lead}: ${tagline.phrases.join(', ')}.`
}

const bySlug = <T extends { slug: string }>(items: readonly T[]) => {
  const map = new Map(items.map((item) => [item.slug, item]))
  return (slug: string) => map.get(slug)
}

export const projectBySlug = bySlug(projects)
export const experimentBySlug = bySlug(experiments)
export const extraBySlug = bySlug(extras)

/** The next older project; the oldest leads to the newest (FR-033). */
export const nextProject = (slug: string): Project | undefined => nextIn(projects, slug)
