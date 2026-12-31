// The words that name things on the cards and pages, in one place, so the terminal's text can say the
// same (feature 005, research R6). No JSX and no content here.
import type { Extra, NowItem, Project, StackItem } from '../../content/schema.ts'

export const EXTRA_KINDS: Record<Extra['kind'], string> = {
  certification: 'Certification',
  talk: 'Talk',
  'open-source': 'Open source',
  writing: 'Writing',
  award: 'Award',
  other: 'Other',
}

export const NOW_KINDS: Record<NowItem['kind'], string> = {
  learning: 'Learning',
  building: 'Building',
}

/** The levels of use, brightest first, as the page and the card list them. */
export const STACK_TIERS = [
  ['core', 'Core'],
  ['regular', 'Regular'],
  ['occasional', 'Occasional'],
] as const satisfies readonly (readonly [StackItem['tier'], string])[]

/** The categories in the order `content/index.ts` sorts them, as the page and the card name them. */
export const STACK_CATEGORIES = [
  ['language', 'Languages'],
  ['frontend', 'Frontend'],
  ['backend', 'Backend'],
  ['infra', 'Infrastructure'],
  ['data', 'Data'],
  ['tool', 'Tools'],
] as const satisfies readonly (readonly [StackItem['category'], string])[]

/** The labelled parts of a full card. */
export const SECTIONS = {
  highlights: 'Highlights',
  instruments: 'Instruments',
  stack: 'Stack',
  links: 'Links',
  shipped: 'Shipped',
  lessons: 'Lessons',
} as const

export const PROJECT_LINKS = [
  ['live', 'Live'],
  ['repo', 'Repository'],
  ['writeup', 'Write-up'],
] as const satisfies readonly (readonly [keyof Project['links'], string])[]

export const LINK_NAMES = { experiment: 'Open the experiment', extra: 'Open' } as const

export const EXPERIMENT_KICKER = 'Experiment · asteroid'
export const extraKicker = (kind: Extra['kind']) => `${EXTRA_KINDS[kind]} · probe`
/** The only hint at the way to Planet 404 (feature 011, FR-005). */
export const SIGNAL = 'Its last report mentions an odd signal beyond the heliopause.'
export const roleKicker = (motto: string) => `Module · ${motto}`
export const FELL_IN = 'Fell in'
/** The stamp of a project that began on /now, before its month (feature 007, D-124). */
export const FROM_NOW = 'From /now'
export const lastCommit = (message: string | undefined) =>
  message ? `last commit ${message}` : undefined
