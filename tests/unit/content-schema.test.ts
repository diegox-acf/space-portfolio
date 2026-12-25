import { describe, expect, test } from 'vitest'
import {
  devNullEntrySchema,
  experimentSchema,
  isPlaceholder,
  linkSchema,
  nowSchema,
  profileSchema,
  projectSchema,
  roleSchema,
  unbracket,
} from '../../content/schema.ts'

// A valid project; each test breaks one thing (data-model.md › Rules).
const project = {
  slug: 'billing-api',
  title: 'Billing API',
  tagline: 'Invoices for every plan',
  date: '2025-06',
  scope: 'M',
  scopeNote: 'Team of 4',
  role: 'Backend lead',
  stack: ['Go', 'AWS'],
  summary: 'Built the **billing** service.',
  highlights: ['Cut invoice time in half', 'Zero downtime migration'],
  instruments: [{ name: 'Webhooks', description: 'Retries with backoff' }],
  links: { repo: 'https://github.com/example/billing' },
  media: { src: '/media/billing.webp', alt: 'The billing dashboard', kind: 'image' },
  palette: 'orange',
}

const accepts = (schema: { safeParse: (v: unknown) => { success: boolean } }, value: unknown) =>
  schema.safeParse(value).success

describe('V1: required fields, no unknown fields', () => {
  test('a complete project passes', () => {
    expect(accepts(projectSchema, project)).toBe(true)
  })
  test('a missing required field fails', () => {
    const { title: _title, ...noTitle } = project
    expect(accepts(projectSchema, noTitle)).toBe(false)
  })
  test('an unknown field fails', () => {
    expect(accepts(projectSchema, { ...project, colour: 'red' })).toBe(false)
  })
  test('optional fields may be left out', () => {
    const { media: _media, palette: _palette, ...bare } = project
    expect(accepts(projectSchema, { ...bare, links: {}, instruments: [] })).toBe(true)
  })
})

describe('V2: months, years and dates', () => {
  test.each(['2025-06', '[2025-06]'])('Project.date accepts %s', (date) => {
    expect(accepts(projectSchema, { ...project, date })).toBe(true)
  })
  test.each(['June 2025', '2025-13', '2025-6', '25-06'])('Project.date rejects %s', (date) => {
    expect(accepts(projectSchema, { ...project, date })).toBe(false)
  })

  const role = {
    slug: 'role-1',
    company: '[Company 1]',
    title: '[Role]',
    start: '2021-03',
    end: 'present',
    summary: '[Summary]',
    shipped: ['[Shipped 1]'],
    stack: ['Java'],
    patch: { motto: '[Motto]', color: 'teal' },
  }
  test('Role.end may be present', () => {
    expect(accepts(roleSchema, role)).toBe(true)
  })
  test('Role.end may not be before Role.start', () => {
    expect(accepts(roleSchema, { ...role, end: '2020-01' })).toBe(false)
  })
  test('Role.end before Role.start is caught inside placeholders too', () => {
    expect(accepts(roleSchema, { ...role, start: '[2021-03]', end: '[2020-01]' })).toBe(false)
  })

  test.each([2024, '[2024]'])('Experiment.year accepts %s', (year) => {
    const experiment = {
      slug: 'exp-1',
      title: '[Experiment 1]',
      summary: '[Summary]',
      year,
      stack: [],
    }
    expect(accepts(experimentSchema, experiment)).toBe(true)
  })
  test('Experiment.year rejects a two-digit year', () => {
    const experiment = { slug: 'exp-1', title: 'x', summary: 'x', year: 24, stack: [] }
    expect(accepts(experimentSchema, experiment)).toBe(false)
  })

  test.each(['2026-12-17', '[2026-12-17]'])('Now.updatedAt accepts %s', (updatedAt) => {
    expect(accepts(nowSchema, { updatedAt, items: [] })).toBe(true)
  })
  test('Now.updatedAt rejects a month', () => {
    expect(accepts(nowSchema, { updatedAt: '2026-12', items: [] })).toBe(false)
  })
})

describe('V3: slug format', () => {
  test.each(['billing-api', 'project-1', 'x'])('accepts %s', (slug) => {
    expect(accepts(projectSchema, { ...project, slug })).toBe(true)
  })
  test.each(['Billing', 'billing_api', 'billing--api', '-billing', 'billing-', ''])(
    'rejects "%s"',
    (slug) => {
      expect(accepts(projectSchema, { ...project, slug })).toBe(false)
    },
  )
})

describe('V5: counts', () => {
  const instrument = { name: 'm', description: 'd' }
  test('Project.instruments allows 0 to 2; a leftover moons field fails (D-086)', () => {
    const count = (n: number) => ({ ...project, instruments: Array(n).fill(instrument) })
    expect(accepts(projectSchema, count(0))).toBe(true)
    expect(accepts(projectSchema, count(2))).toBe(true)
    expect(accepts(projectSchema, count(3))).toBe(false)
    expect(accepts(projectSchema, { ...project, moons: [] })).toBe(false)
  })
  test('Project.highlights needs 2 to 4', () => {
    expect(accepts(projectSchema, { ...project, highlights: ['one'] })).toBe(false)
    expect(accepts(projectSchema, { ...project, highlights: ['1', '2', '3', '4', '5'] })).toBe(
      false,
    )
  })
  test('DevNullEntry.lessons needs 1 to 3', () => {
    const entry = {
      slug: 'old-1',
      name: '[Old 1]',
      years: '2021–2022',
      whyAbandoned: '[Why]',
      lessons: [],
    }
    expect(accepts(devNullEntrySchema, entry)).toBe(false)
    expect(accepts(devNullEntrySchema, { ...entry, lessons: ['[Lesson]'] })).toBe(true)
    expect(accepts(devNullEntrySchema, { ...entry, lessons: ['1', '2', '3', '4'] })).toBe(false)
  })
})

describe('V6: colours are P1 token names', () => {
  test('Project.palette accepts a P1 name and rejects anything else', () => {
    expect(accepts(projectSchema, { ...project, palette: 'tealInk' })).toBe(true)
    expect(accepts(projectSchema, { ...project, palette: 'purple' })).toBe(false)
    expect(accepts(projectSchema, { ...project, palette: '#ff0000' })).toBe(false)
  })
})

describe('V7: link addresses', () => {
  const link = (href: string) => ({ label: 'GitHub', href, kind: 'github' })
  test.each([
    'https://github.com/example',
    'mailto:hi@example.com',
    '/projects/billing-api',
    '[GitHub URL]',
  ])('Link.href accepts %s', (href) => {
    expect(accepts(linkSchema, link(href))).toBe(true)
  })
  test.each([
    'http://example.com',
    'javascript:alert(1)',
    'ftp://example.com',
    '//evil.com',
    'example.com',
  ])('Link.href rejects %s', (href) => {
    expect(accepts(linkSchema, link(href))).toBe(false)
  })
  test('Project.links.repo follows the same rule', () => {
    expect(accepts(projectSchema, { ...project, links: { repo: 'http://example.com' } })).toBe(
      false,
    )
  })
})

describe('V11: Project.media', () => {
  test('a clip is a .webm or .mp4 file under /media/', () => {
    const media = { src: '/media/demo.webm', alt: 'A short demo', kind: 'clip' }
    expect(accepts(projectSchema, { ...project, media })).toBe(true)
    expect(
      accepts(projectSchema, { ...project, media: { ...media, src: '/media/demo.gif' } }),
    ).toBe(false)
  })
  test('the file must be on this site under /media/', () => {
    const media = { ...project.media, src: 'https://cdn.example.com/a.webp' }
    expect(accepts(projectSchema, { ...project, media })).toBe(false)
  })
  test('alt text is required', () => {
    expect(accepts(projectSchema, { ...project, media: { ...project.media, alt: '' } })).toBe(false)
  })
  test('a placeholder media is accepted (D-054)', () => {
    const media = { src: '[screenshot]', alt: '[alt]', kind: 'image' }
    expect(accepts(projectSchema, { ...project, media })).toBe(true)
  })
})

describe('Profile.tagline (002 data-model.md › Tagline, V12, D-065)', () => {
  const base = {
    fullName: 'Diego Adrian Charca Flores',
    nickname: 'Diegox',
    bio: '[Short bio]',
    careerStartYear: '[YEAR]',
    links: [],
  }
  const withTagline = (tagline: unknown) => accepts(profileSchema, { ...base, tagline })
  const phrase = (n: number) => 'x'.repeat(n)

  test('a lead and 1 to 6 one-line phrases are accepted', () => {
    expect(withTagline({ lead: 'Software developer', phrases: ['builds things'] })).toBe(true)
    expect(withTagline({ lead: 'Software developer', phrases: Array(6).fill('a b') })).toBe(true)
  })
  test('a plain string, no phrases or more than 6 are rejected', () => {
    expect(withTagline('Software developer · builds things')).toBe(false)
    expect(withTagline({ lead: 'Software developer', phrases: [] })).toBe(false)
    expect(withTagline({ lead: 'Software developer', phrases: Array(7).fill('a b') })).toBe(false)
  })
  test('an empty or two-line lead is rejected', () => {
    expect(withTagline({ lead: ' ', phrases: ['a b'] })).toBe(false)
    expect(withTagline({ lead: 'Software\ndeveloper', phrases: ['a b'] })).toBe(false)
  })
  test('a phrase is one line, not empty, at most 36 characters', () => {
    expect(withTagline({ lead: 'Dev', phrases: [phrase(36)] })).toBe(true)
    expect(withTagline({ lead: 'Dev', phrases: [phrase(37)] })).toBe(false)
    expect(withTagline({ lead: 'Dev', phrases: [''] })).toBe(false)
    expect(withTagline({ lead: 'Dev', phrases: ['two\nlines'] })).toBe(false)
  })
  test('the brackets of a placeholder do not count towards the 36', () => {
    expect(withTagline({ lead: 'Dev', phrases: [`[${phrase(36)}]`] })).toBe(true)
    expect(withTagline({ lead: 'Dev', phrases: [`[${phrase(37)}]`] })).toBe(false)
    // Every bracket pair is dropped, wherever it sits (the same rule as link previews).
    expect(withTagline({ lead: 'Dev', phrases: [`[${phrase(17)}] and [${phrase(14)}]`] })).toBe(
      true,
    )
    expect(withTagline({ lead: 'Dev', phrases: [`Builds [${phrase(29)}]`] })).toBe(true)
    expect(withTagline({ lead: 'Dev', phrases: [`Builds [${phrase(30)}]`] })).toBe(false)
  })
})

describe('Placeholders (data-model.md › Placeholders)', () => {
  const profile = {
    fullName: 'Diego Adrian Charca Flores',
    nickname: 'Diegox',
    tagline: { lead: 'Software developer', phrases: ['[builds systems from cloud to pixels]'] },
    bio: '[Short bio]',
    careerStartYear: '[YEAR]',
    links: [{ label: 'GitHub', href: '[GitHub URL]', kind: 'github' }],
  }
  test('Profile.careerStartYear accepts [YEAR] and a four-digit year', () => {
    expect(accepts(profileSchema, profile)).toBe(true)
    expect(accepts(profileSchema, { ...profile, careerStartYear: 2018 })).toBe(true)
    expect(accepts(profileSchema, { ...profile, careerStartYear: 'soon' })).toBe(false)
  })
  test.each(['[Project 1]', 'Built [thing] for teams', '[2025-06]', '[GitHub URL]'])(
    '"%s" is a placeholder',
    (text) => {
      expect(isPlaceholder(text)).toBe(true)
    },
  )
  test('unbracket drops every placeholder bracket but keeps Markdown links', () => {
    expect(unbracket('Software developer · [builds things]')).toBe(
      'Software developer · builds things',
    )
    expect(unbracket('[2025-06]')).toBe('2025-06')
    expect(unbracket('See [the docs](https://example.com)')).toBe(
      'See [the docs](https://example.com)',
    )
  })
  test.each(['Billing API', 'See [the docs](https://example.com)', 'no brackets'])(
    '"%s" is not a placeholder',
    (text) => {
      expect(isPlaceholder(text)).toBe(false)
    },
  )
})
