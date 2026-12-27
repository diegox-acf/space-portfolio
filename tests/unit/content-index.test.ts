import { describe, expect, test } from 'vitest'
import {
  newestFirst,
  nextIn,
  shippedFrom,
  sortStack,
  taglineFull,
  taglineLine,
  taglineSpoken,
  visibleNow,
} from '../../content/index.ts'
import type { NowItem, StackItem } from '../../content/schema.ts'

// 002 data-model.md › Tagline (D-065, D-066)
describe('tagline lines', () => {
  const tagline = { lead: 'Software developer', phrases: ['builds things', '[Java backends]'] }
  test('the still line is the lead and the first phrase', () => {
    expect(taglineLine(tagline)).toBe('Software developer · builds things')
  })
  test('the full line is the lead and every phrase', () => {
    expect(taglineFull(tagline)).toBe('Software developer · builds things · [Java backends]')
  })
  test('the spoken line reads the lead and every phrase once', () => {
    expect(taglineSpoken(tagline)).toBe('Software developer: builds things, [Java backends].')
  })
  test('they default to the profile', () => {
    expect(taglineLine()).toMatch(/^Software developer · /)
  })
})

// data-model.md › Order
describe('newest first', () => {
  test('Project.date and Extra.date: newest first, equal dates by title', () => {
    const items = [
      { title: 'B', date: '2024-01' },
      { title: 'C', date: '2025-06' },
      { title: 'A', date: '2024-01' },
    ]
    expect(newestFirst(items, (i) => i.date).map((i) => i.title)).toEqual(['C', 'A', 'B'])
  })

  test('bracketed months sort by the value inside', () => {
    const items = [
      { title: 'old', date: '[2022-11]' },
      { title: 'new', date: '2025-09' },
      { title: 'mid', date: '[2024-04]' },
    ]
    expect(newestFirst(items, (i) => i.date).map((i) => i.title)).toEqual(['new', 'mid', 'old'])
  })

  test('Experiment.year: numbers and bracketed years sort together', () => {
    const items = [
      { title: 'a', year: 2022 },
      { title: 'b', year: '[2025]' },
      { title: 'c', year: 2024 },
    ]
    expect(newestFirst(items, (i) => i.year).map((i) => i.title)).toEqual(['b', 'c', 'a'])
  })

  test('Role.start: newest first', () => {
    const roles = [
      { title: 'first job', start: '[2018-01]' },
      { title: 'current', start: '[2023-05]' },
    ]
    expect(newestFirst(roles, (r) => r.start).map((r) => r.title)).toEqual(['current', 'first job'])
  })

  test('does not change the list it is given', () => {
    const items = [
      { title: 'a', date: '2020-01' },
      { title: 'b', date: '2021-01' },
    ]
    newestFirst(items, (i) => i.date)
    expect(items.map((i) => i.title)).toEqual(['a', 'b'])
  })
})

describe('stack order', () => {
  test('by StackItem.category, then StackItem.tier, then StackItem.name', () => {
    const items: StackItem[] = [
      { name: 'Linux', category: 'tool', tier: 'core' },
      { name: 'Go', category: 'language', tier: 'occasional' },
      { name: 'TypeScript', category: 'language', tier: 'core' },
      { name: 'Java', category: 'language', tier: 'core' },
      { name: 'React', category: 'frontend', tier: 'regular' },
    ]
    expect(sortStack(items).map((i) => i.name)).toEqual([
      'Java',
      'TypeScript',
      'Go',
      'React',
      'Linux',
    ])
  })
})

describe('now', () => {
  test('NowItem.graduatedTo hides the item; the rest keep their order', () => {
    const item = (slug: string, graduatedTo?: string): NowItem => ({
      slug,
      title: slug,
      kind: 'learning',
      started: '2026-01',
      note: 'n',
      ...(graduatedTo ? { graduatedTo } : {}),
    })
    const items = [item('b'), item('shipped', 'project-1'), item('a')]
    expect(visibleNow(items).map((i) => i.slug)).toEqual(['b', 'a'])
  })

  // Feature 007, FR-015.
  test('shippedFrom finds what became a project, earliest start first', () => {
    const item = (slug: string, started: string, graduatedTo?: string): NowItem => ({
      slug,
      title: slug,
      kind: 'building',
      started,
      note: 'n',
      ...(graduatedTo ? { graduatedTo } : {}),
    })
    const items = [
      item('a', '2026-03', 'p'),
      item('b', '[2025-11]', 'p'),
      item('c', '2024-01'),
      item('d', '2024-02', 'q'),
    ]
    expect(shippedFrom('p', items).map((i) => i.slug)).toEqual(['b', 'a'])
    expect(shippedFrom('q', items).map((i) => i.slug)).toEqual(['d'])
    expect(shippedFrom('none', items)).toEqual([])
  })
})

describe('next project (FR-033)', () => {
  const list = [{ slug: 'newest' }, { slug: 'middle' }, { slug: 'oldest' }]
  test('returns the next older project', () => {
    expect(nextIn(list, 'newest')?.slug).toBe('middle')
    expect(nextIn(list, 'middle')?.slug).toBe('oldest')
  })
  test('the oldest returns the newest', () => {
    expect(nextIn(list, 'oldest')?.slug).toBe('newest')
  })
  test('a single project, or an unknown slug, has no next project', () => {
    expect(nextIn([{ slug: 'only' }], 'only')).toBeUndefined()
    expect(nextIn(list, 'missing')).toBeUndefined()
  })
})
