import { describe, expect, test } from 'vitest'
import { experiments, extras, projects } from '../../content/index.ts'
import { buildSiteMap, sitePages } from '../../src/lib/site-map.ts'
import { staticParams } from '../../src/lib/static-params.ts'

// contracts/routes.md › Pages: every page except the 404 page and the forwards (FR-005).
const expected = [
  '/',
  '/about',
  ...projects.map((p) => `/projects/${p.slug}`),
  ...experiments.map((e) => `/experiments/${e.slug}`),
  '/experience',
  '/stack',
  ...extras.map((e) => `/extras/${e.slug}`),
  '/now',
  '/dev/null',
  '/contact',
  '/sky',
  '/system',
  '/colophon',
]

describe('site map (FR-005)', () => {
  test('lists every page in contracts/routes.md', () => {
    expect(sitePages.map((p) => p.path).sort()).toEqual([...expected].sort())
  })

  test('leaves out the forwards and the 404 page', () => {
    const paths = sitePages.map((p) => p.path)
    for (const path of ['/projects', '/experiments', '/extras', '/404', '/lost', '/_not-found']) {
      expect(paths).not.toContain(path)
    }
  })

  test('every page has a title and no address appears twice', () => {
    const paths = sitePages.map((p) => p.path)
    expect(new Set(paths).size).toBe(paths.length)
    for (const page of sitePages) expect(page.title.length).toBeGreaterThan(0)
  })

  test('item pages carry their content title', () => {
    const first = projects[0]!
    expect(sitePages.find((p) => p.path === `/projects/${first.slug}`)?.title).toBe(first.title)
  })

  test('the list is built from the content it is given', () => {
    const pages = buildSiteMap({ projects: projects.slice(0, 1), experiments: [], extras: [] })
    expect(pages.filter((p) => p.path.startsWith('/projects/'))).toHaveLength(1)
    expect(pages.some((p) => p.path.startsWith('/experiments/'))).toBe(false)
  })
})

describe('empty content types (edge case)', () => {
  test('a type with no entries has no map entries', () => {
    const pages = buildSiteMap({ projects: [], experiments: [], extras: [] })
    expect(pages.filter((p) => p.group !== 'Pages')).toEqual([])
    expect(pages.map((p) => p.path)).toContain('/system')
  })

  test('the static params helper returns the _none fallback for an empty list (research R8)', () => {
    expect(staticParams([])).toEqual([{ slug: '_none' }])
    expect(staticParams([{ slug: 'a' }, { slug: 'b' }])).toEqual([{ slug: 'a' }, { slug: 'b' }])
  })
})
