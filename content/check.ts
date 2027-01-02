// The content check (FR-019 to FR-021): specs/001-plain-view/data-model.md › Rules V1–V11, and
// V12 (the tagline) in specs/002-loading-and-hero/data-model.md › Tagline, and V13 (room for eight
// missions) in specs/004-landing-and-cards/data-model.md › Content changes, and V14 (one extra with
// the signal) in specs/011-easter-egg/data-model.md › Content. V1–V14 in all.
// It returns every problem, not only the first, and the list of placeholders.
// Output format: contracts/commands.md › Content check output. Scripts and tests only.
import { colophon } from './colophon.ts'
import { devNull } from './dev-null.ts'
import { experiments } from './experiments.ts'
import { extras } from './extras.ts'
import { now } from './now.ts'
import { offCv } from './off-cv.ts'
import { hasPhoneNumber, isPhoneLink } from './phone.ts'
import { profile } from './profile.ts'
import { projects } from './projects.ts'
import { roles } from './roles.ts'
import { contentFiles, isPlaceholder } from './schema.ts'
import { stack } from './stack.ts'
import { MISSION_BODIES } from '../src/lib/missions.ts'
import { voidFeed } from './void-feed.ts'

export type ContentFile = keyof typeof contentFiles
export type ContentInput = Record<ContentFile, unknown>

/** Where a value sits: file › entry › field. */
export type Location = { file: ContentFile; entry?: string; field: string }
export type Problem = Location & { message: string }
export type Placeholder = Location & { value: string }
export type CheckResult = { problems: Problem[]; placeholders: Placeholder[] }

type Path = (string | number)[]

/** The content as the site uses it. */
export function realContent(): ContentInput {
  return {
    'profile.ts': profile,
    'projects.ts': projects,
    'experiments.ts': experiments,
    'roles.ts': roles,
    'extras.ts': extras,
    'stack.ts': stack,
    'now.ts': now,
    'dev-null.ts': devNull,
    'colophon.ts': colophon,
    'void-feed.ts': voidFeed,
    'off-cv.ts': offCv,
  }
}

const LINK_FIELDS = new Set(['href', 'live', 'repo', 'writeup', 'link'])
// `[text](address)`, also with spaces or <angle brackets> around the address.
const MARKDOWN_LINK = /\]\(\s*<?([^)>\s]+)>?\s*\)/g
const SITE_LINK = /^(https:\/\/[^\s/]|mailto:\S|\/(?![/\\])[^\s\\]*$)/

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** The entry's name for messages: its slug, name, label or title, else its position. */
function entryName(item: unknown, index: number): string {
  if (isRecord(item)) {
    for (const key of ['slug', 'name', 'label', 'title']) {
      if (typeof item[key] === 'string' && item[key]) return item[key]
    }
  }
  return `#${index + 1}`
}

/** Turn a path inside a file into file › entry › field. */
function locate(file: ContentFile, data: unknown, path: Path): Location {
  let node: unknown = data
  for (let i = 0; i < path.length; i++) {
    const key = path[i]!
    if (
      typeof key === 'number' &&
      Array.isArray(node) &&
      (isRecord(node[key]) || node[key] === undefined)
    ) {
      const rest = path.slice(i + 1)
      const entry = entryName(node[key], key)
      return { file, entry, field: rest.length > 0 ? fieldName(rest) : '(entry)' }
    }
    node =
      isRecord(node) || Array.isArray(node)
        ? (node as Record<string | number, unknown>)[key]
        : undefined
  }
  return { file, field: fieldName(path) }
}

const fieldName = (path: Path) =>
  path
    .map((key, i) => (typeof key === 'number' ? `[${key}]` : `${i > 0 ? '.' : ''}${key}`))
    .join('')

/** Every string in a value, with its path. */
function strings(value: unknown, path: Path = []): { path: Path; text: string }[] {
  if (typeof value === 'string') return [{ path, text: value }]
  if (Array.isArray(value)) return value.flatMap((item, i) => strings(item, [...path, i]))
  if (isRecord(value))
    return Object.entries(value).flatMap(([key, item]) => strings(item, [...path, key]))
  return []
}

const pathKey = (path: Path) => path.join('\u0000')

/** Check every content file against the rules. */
export function checkContent(input: ContentInput): CheckResult {
  const problems: Problem[] = []
  const placeholders: Placeholder[] = []
  const report = (file: ContentFile, path: Path, message: string) =>
    problems.push({ ...locate(file, input[file], path), message })

  const files = Object.keys(contentFiles) as ContentFile[]

  // V8, V9 and links inside Markdown, on every string. The number itself is never printed.
  const flagged = new Set<string>()
  for (const file of files) {
    for (const { path, text } of strings(input[file])) {
      const key = path.at(-1)
      if (isPlaceholder(text)) {
        placeholders.push({ ...locate(file, input[file], path), value: text })
      }
      if (typeof key === 'string' && LINK_FIELDS.has(key) && isPhoneLink(text)) {
        report(file, path, 'phone or WhatsApp link (D-038)')
        flagged.add(`${file}\u0000${pathKey(path)}`)
        continue
      }
      for (const [, href] of text.matchAll(MARKDOWN_LINK)) {
        if (!href) continue
        if (isPhoneLink(href)) report(file, path, 'phone or WhatsApp link in Markdown (D-038)')
        else if (!SITE_LINK.test(href) && !isPlaceholder(href))
          report(file, path, 'a Markdown link must be https:, mailto: or a /path')
      }
      if (hasPhoneNumber(text)) {
        report(file, path, 'looks like a phone number (D-038)')
        flagged.add(`${file}\u0000${pathKey(path)}`)
      }
    }
  }

  // V1, V2, V5, V6, V7, V11, V12: the schemas. A field already reported as a phone is not repeated.
  for (const file of files) {
    const result = contentFiles[file].safeParse(input[file])
    if (result.success) continue
    for (const issue of result.error.issues) {
      const path = issue.path.filter((key): key is string | number => typeof key !== 'symbol')
      if (flagged.has(`${file}\u0000${pathKey(path)}`)) continue
      report(file, path, issue.message)
    }
  }

  // V3: slugs are unique within their type.
  const lists: [ContentFile, Path, unknown][] = [
    ...(['projects.ts', 'experiments.ts', 'roles.ts', 'extras.ts', 'dev-null.ts'] as const).map(
      (file): [ContentFile, Path, unknown] => [file, [], input[file]],
    ),
    ['now.ts', ['items'], isRecord(input['now.ts']) ? input['now.ts'].items : undefined],
  ]
  for (const [file, base, list] of lists) {
    if (!Array.isArray(list)) continue
    const seen = new Set<string>()
    list.forEach((item, i) => {
      const slug = isRecord(item) ? item.slug : undefined
      if (typeof slug !== 'string') return
      if (seen.has(slug)) report(file, [...base, i, 'slug'], `"${slug}" is used twice`)
      seen.add(slug)
    })
  }

  // V4: stack names exist in stack.ts; graduatedTo names a project.
  const stackNames = new Set(
    (Array.isArray(input['stack.ts']) ? input['stack.ts'] : []).flatMap((item) =>
      isRecord(item) && typeof item.name === 'string' ? [item.name] : [],
    ),
  )
  for (const file of ['projects.ts', 'experiments.ts', 'roles.ts'] as const) {
    const list = input[file]
    if (!Array.isArray(list)) continue
    list.forEach((item, i) => {
      const names = isRecord(item) && Array.isArray(item.stack) ? item.stack : []
      for (const name of names) {
        if (typeof name === 'string' && !isPlaceholder(name) && !stackNames.has(name)) {
          report(file, [i, 'stack'], `"${name}" is not in stack.ts`)
        }
      }
    })
  }
  const projectSlugs = new Set(
    (Array.isArray(input['projects.ts']) ? input['projects.ts'] : []).flatMap((item) =>
      isRecord(item) && typeof item.slug === 'string' ? [item.slug] : [],
    ),
  )
  const nowItems =
    isRecord(input['now.ts']) && Array.isArray(input['now.ts'].items) ? input['now.ts'].items : []
  nowItems.forEach((item, i) => {
    const target = isRecord(item) ? item.graduatedTo : undefined
    if (typeof target === 'string' && !projectSlugs.has(target)) {
      report('now.ts', ['items', i, 'graduatedTo'], `"${target}" is not a project`)
    }
  })

  // V13: one body per mission, and the solar system has eight to offer (D-086).
  const projectList = input['projects.ts']
  if (Array.isArray(projectList) && projectList.length > MISSION_BODIES.length)
    problems.push({
      file: 'projects.ts',
      field: '',
      message: `${projectList.length} projects, but the solar system has room for ${MISSION_BODIES.length} (V13)`,
    })

  // V14: exactly one probe heard the signal, the only hint at Planet 404 (D-155).
  const extraList = input['extras.ts']
  if (Array.isArray(extraList) && extraList.length > 0) {
    const count = extraList.filter((item) => isRecord(item) && item.signal === true).length
    if (count !== 1)
      problems.push({
        file: 'extras.ts',
        field: 'signal',
        message: `${count} extras have the signal, exactly one must (V14)`,
      })
  }

  const order = (p: Location) => files.indexOf(p.file)
  problems.sort((a, b) => order(a) - order(b))
  return { problems, placeholders }
}

/** The last line of defence for D-038: anything printed that looks like a phone number is hidden. */
const HIDDEN = '[hidden: looks like a phone number]'
const safe = (text: string) => (hasPhoneNumber(text) ? HIDDEN : text)

/** `file › entry › field`; a problem with the whole file has only its name. */
const where = (l: Location) =>
  [l.file, l.entry && safe(l.entry), l.field && safe(l.field)].filter(Boolean).join(' › ')

/** The command's output and exit code (contracts/commands.md). */
export function formatReport({ problems, placeholders }: CheckResult): {
  text: string
  exitCode: 0 | 1
} {
  if (problems.length > 0) {
    const head = `Content: ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}`
    return {
      text: [head, ...problems.map((p) => `  ${where(p)}: ${safe(p.message)}`)].join('\n'),
      exitCode: 1,
    }
  }
  const head = `Content: OK · ${placeholders.length} placeholders`
  return {
    text: [head, ...placeholders.map((p) => `  ${where(p)}: ${safe(p.value)}`)].join('\n'),
    exitCode: 0,
  }
}
