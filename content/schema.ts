// Content schemas, checked before every build (FR-019). Fields: docs/experience/content-model.md.
// Rules: specs/001-plain-view/data-model.md › Rules (V1–V3, V5–V7, V11) and › Placeholders;
// V12 (the tagline): specs/002-loading-and-hero/data-model.md › Tagline. V13 (room for eight
// missions) and V14 (one extra with the signal) need the whole list, so they live in check.ts.
// V1–V14 in all.
// The TypeScript types come from these schemas. Only scripts and tests import this file;
// pages import types with `import type`, so zod never reaches the browser.
import { z } from 'zod'
import { palette } from '../tokens/generated/tokens.ts'
import { isPlaceholder, unbracket, unwrap } from './placeholder.ts'

export { isPlaceholder, unbracket, unwrap }

const text = z.string().trim().min(1)
const markdown = text

// V2: months, years, dates. A placeholder wraps a valid value: `[2025-06]`.
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const orBracketed = (pattern: RegExp, message: string) =>
  z.string().refine((v) => pattern.test(unwrap(v)), { error: message })

export const month = orBracketed(MONTH, 'expected YYYY-MM')
export const roleEnd = z.union([z.literal('present'), month])
const day = orBracketed(DAY, 'expected YYYY-MM-DD')
const year = z.union([
  z.number().int().min(1000).max(9999),
  z.string().regex(/^\[(\d{4}|YEAR)\]$/, 'expected a four-digit year or [YEAR]'),
])

// V3: slugs (uniqueness within a type is checked in content/check.ts).
export const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use a-z, 0-9 and single dashes')

// V7: https:, mailto: or a path on this site. A whole-field placeholder is allowed.
export const href = z
  .string()
  .refine(
    (v) =>
      /^https:\/\/[^\s/]/.test(v) ||
      /^mailto:\S+$/.test(v) ||
      /^\/(?![/\\])[^\s\\]*$/.test(v) ||
      /^\[[^\]]+\]$/.test(v),
    { error: 'expected an https:, mailto: or /path address' },
  )

// V6: colours are P1 token names.
const colourNames = Object.keys(palette) as [keyof typeof palette, ...(keyof typeof palette)[]]
export const colour = z.enum(colourNames)

export const linkSchema = z.strictObject({
  label: text,
  href,
  kind: z.enum(['email', 'github', 'linkedin', 'x', 'site', 'other']),
})

// V12: the tagline is a lead and 1 to 6 phrases for the split-flap board (D-065). Each is one
// line; a phrase holds at most 36 characters, not counting placeholder brackets (every pair,
// wherever it sits: the same rule as link previews).
const oneLine = text.refine((v) => !/[\r\n]/.test(v), { error: 'one line only' })
export const TAGLINE_PHRASE_MAX = 36
export const taglineSchema = z.strictObject({
  lead: oneLine,
  phrases: z
    .array(
      oneLine.refine((v) => unbracket(v).length <= TAGLINE_PHRASE_MAX, {
        error: `at most ${TAGLINE_PHRASE_MAX} characters (V12)`,
      }),
    )
    .min(1, { error: 'at least one phrase (V12)' })
    .max(6, { error: 'at most 6 phrases (V12)' }),
})

export const profileSchema = z.strictObject({
  fullName: text,
  nickname: text,
  tagline: taglineSchema,
  bio: markdown,
  location: text.optional(),
  careerStartYear: year,
  links: z.array(linkSchema),
})

// V11: a file on this site under /media/, alt text required (D-054).
const mediaSchema = z
  .strictObject({
    src: z
      .string()
      .regex(/^(\/media\/(?!.*\.\.)[\w./-]+|\[[^\]]+\])$/, 'expected a file under /media/'),
    alt: text,
    kind: z.enum(['image', 'clip']),
  })
  .refine((m) => m.kind !== 'clip' || /\.(webm|mp4)$/.test(m.src) || isPlaceholder(m.src), {
    error: 'a clip is a .webm or .mp4 file',
    path: ['src'],
  })

export const projectSchema = z.strictObject({
  slug,
  title: text,
  tagline: text,
  date: month,
  scope: z.enum(['S', 'M', 'L']),
  scopeNote: text,
  role: text,
  stack: z.array(text),
  summary: markdown,
  highlights: z.array(text).min(2).max(4),
  instruments: z.array(z.strictObject({ name: text, description: text })).max(2),
  links: z.strictObject({ live: href.optional(), repo: href.optional(), writeup: href.optional() }),
  media: mediaSchema.optional(),
  palette: colour.optional(),
})

export const experimentSchema = z.strictObject({
  slug,
  title: text,
  summary: text,
  year,
  stack: z.array(text),
  link: href.optional(),
})

export const roleSchema = z
  .strictObject({
    slug,
    company: text,
    title: text,
    start: month,
    end: roleEnd,
    location: text.optional(),
    summary: markdown,
    shipped: z.array(text).min(1),
    stack: z.array(text),
    patch: z.strictObject({ motto: text, color: colour }),
  })
  .refine((r) => r.end === 'present' || unwrap(r.end) >= unwrap(r.start), {
    error: 'end is before start',
    path: ['end'],
  })

export const extraSchema = z.strictObject({
  slug,
  kind: z.enum(['certification', 'talk', 'open-source', 'writing', 'award', 'other']),
  title: text,
  issuer: text,
  date: month,
  link: href.optional(),
  summary: text,
  /** Its probe heard something beyond the heliopause: the only hint at Planet 404 (D-155, V14). */
  signal: z.literal(true).optional(),
})

export const stackItemSchema = z.strictObject({
  name: text,
  category: z.enum(['language', 'frontend', 'backend', 'infra', 'data', 'tool']),
  tier: z.enum(['core', 'regular', 'occasional']),
})

export const nowItemSchema = z.strictObject({
  slug,
  title: text,
  kind: z.enum(['learning', 'building']),
  started: month,
  note: text,
  progress: text.optional(),
  graduatedTo: slug.optional(),
})

export const nowSchema = z.strictObject({
  updatedAt: day,
  items: z.array(nowItemSchema),
})

export const devNullEntrySchema = z.strictObject({
  slug,
  name: text,
  years: text,
  whyAbandoned: text,
  lessons: z.array(text).min(1).max(3),
  lastCommit: text.optional(),
})

export const voidFeedSchema = z.array(text)

export const offCvFactSchema = z.strictObject({ label: text, text })

export const colophonSchema = z.strictObject({
  sections: z.array(
    z.strictObject({
      title: text,
      items: z.array(z.strictObject({ label: text, href: href.optional(), note: text.optional() })),
    }),
  ),
})

/** One schema per content file, in the order the check reports them. */
export const contentFiles = {
  'profile.ts': profileSchema,
  'projects.ts': z.array(projectSchema),
  'experiments.ts': z.array(experimentSchema),
  'roles.ts': z.array(roleSchema),
  'extras.ts': z.array(extraSchema),
  'stack.ts': z.array(stackItemSchema),
  'now.ts': nowSchema,
  'dev-null.ts': z.array(devNullEntrySchema),
  'colophon.ts': colophonSchema,
  'void-feed.ts': voidFeedSchema,
  'off-cv.ts': z.array(offCvFactSchema),
} as const

export type Link = z.infer<typeof linkSchema>
export type Profile = z.infer<typeof profileSchema>
export type Project = z.infer<typeof projectSchema>
export type ProjectMedia = z.infer<typeof mediaSchema>
export type Experiment = z.infer<typeof experimentSchema>
export type Role = z.infer<typeof roleSchema>
export type Extra = z.infer<typeof extraSchema>
export type StackItem = z.infer<typeof stackItemSchema>
export type NowItem = z.infer<typeof nowItemSchema>
export type Now = z.infer<typeof nowSchema>
export type DevNullEntry = z.infer<typeof devNullEntrySchema>
export type OffCvFact = z.infer<typeof offCvFactSchema>
export type Colophon = z.infer<typeof colophonSchema>
