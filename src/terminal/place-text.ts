// Every place as text (data-model.md › Place text): the same content and the same labels as its plain
// page. tests/component/terminal-text.test.tsx compares the two, for every place.
import {
  colophon,
  devNull,
  experimentBySlug,
  extraBySlug,
  nowItems,
  nowUpdatedAt,
  profile,
  projectBySlug,
  roles,
  shippedFrom,
  stack,
  taglineFull,
} from '../../content/index.ts'
import { offCv } from '../../content/off-cv.ts'
import type { Experiment, Extra, Link, Project, Role } from '../../content/schema.ts'
import { formatMonth, formatRange } from '../lib/dates.ts'
import {
  EXPERIMENT_KICKER,
  FELL_IN,
  FROM_NOW,
  LINK_NAMES,
  NOW_KINDS,
  PROJECT_LINKS,
  SECTIONS,
  SIGNAL,
  STACK_CATEGORIES,
  STACK_TIERS,
  extraKicker,
  lastCommit,
  roleKicker,
} from '../lib/labels.ts'
import { safeHref } from '../lib/links.ts'
import { LOST_FOUND, PATCH_FILES } from '../lib/lost-found.ts'
import { PLANET_404 } from '../lib/planet-404.ts'
import { GAP, text, type Line, type Part } from './lines.ts'
import { readMarkdown } from './markdown.ts'
import type { Place } from './tree.ts'

/** What an empty page says too. */
const NOTHING = 'Nothing here yet.'

const dots = (parts: (string | undefined)[]) => parts.filter(Boolean).join(' · ')

/** A label as a link, then its address to read; a placeholder or an unsafe address is only the label. */
function linkParts(label: string, href: string | undefined): Part[] {
  const safe = safeHref(href)
  if (!safe) return [label]
  return [{ href: safe, text: label }, `  ${safe.replace(/^(?:https:\/\/|mailto:)/, '')}`]
}

function heading(title: string, kicker: string | undefined, meta = ''): Line[] {
  return [
    text(title, 'bright', { heading: 2 }),
    ...(kicker ? [text(kicker, 'dim', { caps: true })] : []),
    ...(meta ? [text(meta, 'dim')] : []),
  ]
}

/** One of several on a page: a role, something in progress, something that fell in. */
function entry(kicker: string, title: string, meta: string): Line[] {
  return [
    GAP,
    text(kicker, 'dim', { caps: true }),
    text(title, 'bright', { heading: 3 }),
    ...(meta ? [text(meta, 'dim')] : []),
  ]
}

/** `heading`: 4 inside one of several. */
function section(label: string, lines: Line[], heading: 3 | 4 = 3): Line[] {
  return lines.length > 0 ? [GAP, text(label, 'dim', { caps: true, heading }), ...lines] : []
}

const bullets = (items: readonly (string | Part[])[]) =>
  items.map((item) => text(typeof item === 'string' ? [item] : item, 'normal', { mark: '*' }))
const together = (items: readonly string[]) => (items.length > 0 ? [text(items.join(', '))] : [])
const linkList = (links: readonly Link[]) =>
  bullets(links.map((link) => linkParts(link.label, link.href)))

export function projectText(project: Project): Line[] {
  const { media } = project
  return [
    GAP,
    text(project.tagline),
    ...(media ? [GAP, text(`[${media.kind}: ${media.alt}]`, 'dim')] : []),
    GAP,
    ...readMarkdown(project.summary),
    ...section(SECTIONS.highlights, bullets(project.highlights)),
    ...section(
      SECTIONS.instruments,
      bullets(project.instruments.map(({ name, description }) => `${name}: ${description}`)),
    ),
    ...section(SECTIONS.stack, together(project.stack)),
    ...section(
      SECTIONS.links,
      bullets(
        PROJECT_LINKS.filter(([key]) => project.links[key] !== undefined).map(([key, label]) =>
          linkParts(label, project.links[key]),
        ),
      ),
    ),
  ]
}

export function experimentText(experiment: Experiment): Line[] {
  return [
    GAP,
    text(experiment.summary),
    ...section(SECTIONS.stack, together(experiment.stack)),
    ...(experiment.link ? [GAP, text(linkParts(LINK_NAMES.experiment, experiment.link))] : []),
  ]
}

export function extraText(extra: Extra): Line[] {
  return [
    GAP,
    text(extra.summary),
    ...(extra.signal ? [GAP, text(SIGNAL)] : []),
    ...(extra.link ? [GAP, text(linkParts(LINK_NAMES.extra, extra.link))] : []),
  ]
}

function roleText(role: Role): Line[] {
  return [
    ...entry(
      roleKicker(role.patch.motto),
      `${role.title} · ${role.company}`,
      dots([formatRange(role.start, role.end), role.location]),
    ),
    GAP,
    ...readMarkdown(role.summary),
    ...section(SECTIONS.shipped, bullets(role.shipped), 4),
    ...section(SECTIONS.stack, together(role.stack), 4),
  ]
}

function stackText(): Line[] {
  return STACK_TIERS.flatMap(([tier, title]) => {
    const items = stack.filter((item) => item.tier === tier)
    return section(
      title,
      STACK_CATEGORIES.flatMap(([category, label]) => {
        const names = items.filter((item) => item.category === category).map((item) => item.name)
        return names.length > 0
          ? [text(`${label}: ${names.join(', ')}`, 'normal', { mark: '*' })]
          : []
      }),
    )
  })
}

/** What nobody put on the CV: on Planet 404's card, and by the secret command. */
export const factLines = (facts = offCv): Line[] =>
  facts.length > 0
    ? bullets(facts.map(({ label, text }) => `${label}: ${text}`))
    : [text(LOST_FOUND.nothing)]

/** The pages that aren't one item of a list. */
const PAGES: Record<string, (place: Place) => Line[]> = {
  '/about': ({ title, where }) => [
    ...heading(title, where, dots([profile.fullName, profile.nickname, profile.location])),
    GAP,
    ...readMarkdown(profile.bio),
    GAP,
    text(taglineFull()),
    GAP,
    ...linkList(profile.links),
  ],
  '/contact': ({ title, where }) => [...heading(title, where), GAP, ...linkList(profile.links)],
  '/experience': ({ title, where }) => [...heading(title, where), ...roles.flatMap(roleText)],
  '/stack': ({ title, where }) => [...heading(title, where), ...stackText()],
  '/now': ({ title, where }) => [
    ...heading(title, where, `Updated ${formatMonth(nowUpdatedAt)}`),
    ...nowItems.flatMap((item) => [
      ...entry(
        NOW_KINDS[item.kind],
        item.title,
        dots([`since ${formatMonth(item.started)}`, item.progress]),
      ),
      text(item.note),
    ]),
  ],
  '/dev/null': ({ title, where }) => [
    ...heading(title, where),
    ...(devNull.length === 0 ? [GAP, text(NOTHING)] : []),
    ...devNull.flatMap((item) => [
      ...entry(FELL_IN, item.name, dots([item.years, lastCommit(item.lastCommit)])),
      GAP,
      text(item.whyAbandoned),
      ...section(SECTIONS.lessons, bullets(item.lessons), 4),
    ]),
  ],
  [PLANET_404]: ({ title, where }) => [
    ...heading(title, where),
    GAP,
    text(LOST_FOUND.lead),
    GAP,
    ...factLines(),
    ...section(
      LOST_FOUND.patch,
      bullets(
        PATCH_FILES.map(({ href, label }) => [{ href, text: label, file: true }, `  ${href}`]),
      ),
    ),
    GAP,
    text([
      `${LOST_FOUND.more[0]} `,
      { run: LOST_FOUND.command, text: LOST_FOUND.command },
      ` ${LOST_FOUND.more[1]}`,
    ]),
  ],
}

/** What `cat` prints for a place. */
export function placeText(place: Place): Line[] {
  const page = PAGES[place.path]
  if (page) return page(place)
  const { name, title, where } = place
  const project = place.path.startsWith('/projects/') ? projectBySlug(name) : undefined
  if (project) {
    const meta = dots([formatMonth(project.date), project.role, project.scopeNote])
    const [from] = shippedFrom(name)
    return [
      ...heading(title, where, meta),
      ...(from ? [text(`${FROM_NOW} ${formatMonth(from.started)}`, 'dim')] : []),
      ...projectText(project),
    ]
  }
  const experiment = place.path.startsWith('/experiments/') ? experimentBySlug(name) : undefined
  if (experiment) {
    const meta = formatMonth(String(experiment.year))
    return [...heading(title, EXPERIMENT_KICKER, meta), ...experimentText(experiment)]
  }
  const extra = extraBySlug(name)
  if (!extra) return heading(title, where)
  const meta = dots([extra.issuer, formatMonth(extra.date)])
  return [...heading(title, extraKicker(extra.kind), meta), ...extraText(extra)]
}

export function colophonText(): Line[] {
  return [
    text('Colophon', 'bright', { heading: 2 }),
    ...colophon.sections.flatMap(({ title, items }) =>
      section(
        title,
        bullets(
          items.map(({ label, note, href }) => {
            // Between the label and its address, as the page reads.
            const [name = label, address] = href ? linkParts(label, href) : [label]
            return [name, ...(note ? [` · ${note}`] : []), ...(address ? [address] : [])]
          }),
        ),
      ),
    ),
  ]
}
