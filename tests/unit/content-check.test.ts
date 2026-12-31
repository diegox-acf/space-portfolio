import { describe, expect, test } from 'vitest'
import { checkContent, formatReport, realContent, type ContentInput } from '../../content/check.ts'
import * as broken from '../fixtures/content/broken.ts'

// data-model.md › Rules V1–V11; contracts/commands.md › Content check output.
const withFile = (file: keyof ContentInput, value: unknown) =>
  checkContent({ ...realContent(), [file]: value })
const lines = (file: keyof ContentInput, value: unknown) =>
  withFile(file, value).problems.map(
    (p) => `${p.file} › ${p.entry ? `${p.entry} › ` : ''}${p.field}: ${p.message}`,
  )

describe('checkContent', () => {
  test('the real content passes and lists its placeholders (V10)', () => {
    const result = checkContent(realContent())
    expect(result.problems).toEqual([])
    expect(result.placeholders.length).toBeGreaterThan(0)
    expect(
      result.placeholders.some((p) => p.file === 'profile.ts' && p.field === 'tagline.phrases[0]'),
    ).toBe(true)
  })

  test('V12: a tagline phrase over 36 characters names the phrase', () => {
    const profile = realContent()['profile.ts'] as Record<string, unknown>
    const tagline = { lead: 'Software developer', phrases: ['x'.repeat(37)] }
    expect(lines('profile.ts', { ...profile, tagline })).toContainEqual(
      expect.stringMatching(/^profile\.ts › tagline\.phrases\[0\]: /),
    )
  })

  test('V1: a missing field names the file, entry and field', () => {
    expect(lines('projects.ts', broken.missingField)).toContainEqual(
      expect.stringMatching(/^projects\.ts › project-1 › title: /),
    )
  })

  test('V2: a wrong date', () => {
    expect(lines('projects.ts', broken.wrongDate)).toContainEqual(
      'projects.ts › project-1 › date: expected YYYY-MM',
    )
  })

  test('V3: a repeated slug', () => {
    expect(lines('projects.ts', broken.repeatedSlug)).toContainEqual(
      expect.stringMatching(/^projects\.ts › project-1 › slug: .*used twice/),
    )
  })

  test('V4: an unknown stack name and an unknown graduatedTo', () => {
    expect(lines('projects.ts', broken.unknownStack)).toContainEqual(
      expect.stringMatching(/^projects\.ts › project-1 › stack: "Cobol" is not in stack\.ts/),
    )
    expect(lines('now.ts', broken.unknownGraduate)).toContainEqual(
      expect.stringMatching(/^now\.ts › .* › graduatedTo: "no-such-project" is not a project/),
    )
  })

  test('V8: tel:, sms: and WhatsApp links fail, in fields and in Markdown, without printing the number', () => {
    const found = lines('profile.ts', broken.phoneLinks)
    expect(found.filter((l) => l.includes('phone or WhatsApp link'))).toHaveLength(3)
    expect(found.join('\n')).not.toContain('5550101')
    expect(lines('profile.ts', broken.markdownPhoneLink)).toContainEqual(
      expect.stringMatching(/^profile\.ts › bio: .*phone or WhatsApp link/),
    )
  })

  test('V9: a phone-like number in text fails and is never printed', () => {
    const found = lines('experiments.ts', broken.phoneInText)
    expect(found).toContainEqual(
      expect.stringMatching(/^experiments\.ts › experiment-1 › summary: looks like a phone number/),
    )
    expect(found.join('\n')).not.toMatch(/555|1234/)
  })

  test('V11: media on another domain', () => {
    expect(lines('projects.ts', broken.outsideMedia)).toContainEqual(
      expect.stringMatching(/^projects\.ts › project-1 › media\.src: /),
    )
  })

  test('V13: the solar system has room for 8 projects', () => {
    const [first] = realContent()['projects.ts'] as { slug: string }[]
    const count = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...first!, slug: `project-${i + 1}` }))
    expect(formatReport(withFile('projects.ts', count(8))).exitCode).toBe(0)
    const nine = formatReport(withFile('projects.ts', count(9)))
    expect(nine.exitCode).toBe(1)
    expect(nine.text).toContain(
      'projects.ts: 9 projects, but the solar system has room for 8 (V13)',
    )
  })

  test('V14: exactly one extra has the signal, unless there are none', () => {
    const list = realContent()['extras.ts'] as Record<string, unknown>[]
    const marked = (n: number) =>
      list.map((extra, i) => ({ ...extra, signal: i < n ? true : undefined }))
    expect(lines('extras.ts', marked(1))).toEqual([])
    expect(lines('extras.ts', [])).toEqual([])
    for (const n of [0, 2])
      expect(lines('extras.ts', marked(n))).toEqual([
        `extras.ts › signal: ${n} extras have the signal, exactly one must (V14)`,
      ])
  })

  test('every problem is listed, not only the first', () => {
    const result = checkContent({
      ...realContent(),
      'projects.ts': broken.wrongDate,
      'experiments.ts': broken.phoneInText,
      'profile.ts': broken.phoneLinks,
    })
    const files = new Set(result.problems.map((p) => p.file))
    expect(files).toEqual(new Set(['projects.ts', 'experiments.ts', 'profile.ts']))
  })
})

describe('the report never prints a phone number (D-038)', () => {
  const printed = (file: keyof ContentInput, value: unknown) =>
    formatReport(withFile(file, value)).text

  test('in a repeated value: an unknown stack name', () => {
    const projects = realContent()['projects.ts'] as { stack: string[] }[]
    const text = printed(
      'projects.ts',
      projects.map((p, i) => (i === 0 ? { ...p, stack: ['612345678'] } : p)),
    )
    expect(text).toContain('[hidden: looks like a phone number]')
    expect(text).not.toMatch(/612/)
  })

  test('in an entry name', () => {
    const roles = realContent()['roles.ts'] as { slug: string }[]
    const text = printed(
      'roles.ts',
      roles.map((r, i) => (i === 0 ? { ...r, slug: 'Call 612 345 678' } : r)),
    )
    expect(text).not.toMatch(/612/)
  })

  test('in a placeholder value on the OK list', () => {
    const profile = realContent()['profile.ts'] as Record<string, unknown>
    const result = withFile('profile.ts', { ...profile, location: '[Call 612/345/678]' })
    expect(formatReport({ ...result, problems: [] }).text).not.toMatch(/612/)
  })
})

describe('the report (SC-009)', () => {
  test('a valid set: "Content: OK · N placeholders" and exit code 0', () => {
    const result = checkContent(realContent())
    const report = formatReport(result)
    expect(report.exitCode).toBe(0)
    expect(report.text).toMatch(
      new RegExp(`^Content: OK · ${result.placeholders.length} placeholders`),
    )
    expect(report.text).toContain('  profile.ts › tagline.phrases[0]: [')
  })

  test('problems: "Content: N problems", one line each, exit code 1', () => {
    const report = formatReport(withFile('projects.ts', broken.wrongDate))
    expect(report.exitCode).toBe(1)
    expect(report.text.split('\n')[0]).toBe('Content: 1 problem')
    expect(report.text).toContain('  projects.ts › project-1 › date: expected YYYY-MM')
  })
})
