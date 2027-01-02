import type { Metadata } from 'next'
import { describe, expect, test } from 'vitest'
import { experiments, extras, profile, projects } from '../../content/index.ts'
import { site } from '../../content/site.ts'
import { fullAddress, robotsRules, sitemapEntries } from '../../src/lib/crawl.ts'
import { jsonLdText, personJsonLd } from '../../src/lib/json-ld.ts'
import { pageTitle, robotsFor } from '../../src/lib/metadata.ts'
import { sitePages } from '../../src/lib/site-map.ts'

// FR-023 to FR-025, contracts/routes.md (every page: title, description, canonical, OG and Twitter
// tags with /og.png; noindex until launch).
type Module = {
  metadata?: Metadata
  generateMetadata?: (p: { params: Promise<{ slug: string }> }) => Promise<Metadata>
}

const MODULES: Record<string, () => Promise<Module>> = {
  '/': () => import('../../app/page.tsx'),
  '/about': () => import('../../app/about/page.tsx'),
  '/experience': () => import('../../app/experience/page.tsx'),
  '/stack': () => import('../../app/stack/page.tsx'),
  '/now': () => import('../../app/now/page.tsx'),
  '/dev/null': () => import('../../app/dev/null/page.tsx'),
  '/contact': () => import('../../app/contact/page.tsx'),
  '/sky': () => import('../../app/sky/page.tsx'),
  '/system': () => import('../../app/system/page.tsx'),
  '/colophon': () => import('../../app/colophon/page.tsx'),
  '/projects/': () => import('../../app/projects/[slug]/page.tsx'),
  '/experiments/': () => import('../../app/experiments/[slug]/page.tsx'),
  '/extras/': () => import('../../app/extras/[slug]/page.tsx'),
}

async function metadataFor(path: string): Promise<Metadata> {
  const slugged = /^(\/(?:projects|experiments|extras)\/)(.+)$/.exec(path)
  const mod = await MODULES[slugged ? (slugged[1] ?? '') : path]!()
  if (slugged) return mod.generateMetadata!({ params: Promise.resolve({ slug: slugged[2] ?? '' }) })
  return mod.metadata!
}

const titleFor = (path: string, title: string) => (path === '/' ? pageTitle() : pageTitle(title))

describe('every page has its full metadata (FR-023)', () => {
  test('the page list covers every kind of page', () => {
    // Home, About, Experience, Stack, Now, /dev/null, Contact, Tonight’s sky, Map and Colophon, plus one per item.
    expect(sitePages.length).toBe(10 + projects.length + experiments.length + extras.length)
  })

  for (const { path, title } of sitePages) {
    test(`${path}`, async () => {
      const m = await metadataFor(path)
      expect(m.title).toBe(titleFor(path, title))
      expect(typeof m.description === 'string' && m.description.length > 0).toBe(true)
      expect(m.description).not.toMatch(/^\[|\]$/)
      expect(m.alternates?.canonical).toBe(path)
      expect(m.openGraph).toMatchObject({
        url: path,
        title: m.title,
        description: m.description,
        siteName: profile.nickname,
        images: [{ url: '/og.png', width: 1200, height: 630 }],
      })
      expect(m.twitter).toMatchObject({
        card: 'summary_large_image',
        title: m.title,
        description: m.description,
        images: [{ url: '/og.png' }],
      })
      expect(m.robots).toEqual(robotsFor(true))
    })
  }
})

describe('the launch setting (FR-025)', () => {
  test('before launch every page asks not to be listed', () => {
    expect(site.launched).toBe(false)
    expect(robotsFor(true, false)).toEqual({ index: false, follow: true })
  })

  test('after launch pages may be listed', () => {
    expect(robotsFor(true, true)).toEqual({ index: true, follow: true })
  })

  test('the forwards and the 404 page are never listed', async () => {
    expect(robotsFor(false, true)).toEqual({ index: false, follow: true })
    for (const load of [
      () => import('../../app/projects/page.tsx'),
      () => import('../../app/experiments/page.tsx'),
      () => import('../../app/extras/page.tsx'),
      () => import('../../app/not-found.tsx'),
      () => import('../../app/lost/page.tsx'),
    ]) {
      expect(((await load()) as Module).metadata?.robots).toMatchObject({ index: false })
    }
  })
})

describe('JSON-LD Person (FR-024)', () => {
  const links = [
    { label: 'Email', href: 'mailto:me@example.com', kind: 'email' as const },
    { label: 'GitHub', href: 'https://github.com/example', kind: 'github' as const },
    { label: 'LinkedIn', href: '[LinkedIn URL]', kind: 'linkedin' as const },
  ]

  test('name, nickname and address, with only real profile links in sameAs', () => {
    expect(personJsonLd({ ...profile, links }, 'https://example.com')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Diego Adrian Charca Flores',
      alternateName: 'Diegox',
      url: 'https://example.com',
      sameAs: ['https://github.com/example'],
    })
  })

  test('with only placeholder links, sameAs is left out', () => {
    expect(personJsonLd(profile, site.url)).not.toHaveProperty('sameAs')
  })

  test('the script text cannot close its own tag', () => {
    expect(jsonLdText({ name: '</script><script>x()</script>' })).not.toContain('<')
  })
})

describe('robots.txt and the sitemap (contracts/routes.md › Files)', () => {
  test('before launch: crawling allowed, no sitemap named', () => {
    expect(robotsRules(false, 'https://example.com')).toEqual({
      rules: { userAgent: '*', allow: '/' },
    })
  })

  test('after launch: crawling allowed and the sitemap named', () => {
    expect(robotsRules(true, 'https://example.com')).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: 'https://example.com/sitemap.xml',
    })
  })

  test('the sitemap is exactly the page list, as full addresses', () => {
    expect(sitemapEntries('https://example.com').map((e) => e.url)).toEqual(
      sitePages.map((p) => fullAddress(p.path, 'https://example.com')),
    )
  })

  test('nothing in the sitemap gives Planet 404 away (feature 011, FR-013)', () => {
    expect(sitePages.some(({ path, title }) => /planet|404/i.test(path + title))).toBe(false)
  })

  test('the home address has no trailing slash, like its canonical tag', () => {
    expect(fullAddress('/', 'https://example.com')).toBe('https://example.com')
    expect(fullAddress('/about', 'https://example.com')).toBe('https://example.com/about')
  })
})
