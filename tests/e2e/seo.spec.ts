import { expect, test } from '@playwright/test'
import { sitePages } from '../../src/lib/site-map.ts'
import { rememberPlain } from './support/plain.ts'

// The plain pages themselves (feature 004: a place's address arrives in the universe).
test.beforeEach(({ page }) => rememberPlain(page))

// US5, SC-010, contracts/routes.md: link-preview tags on every page type, and the crawl files.
const ONE_OF_EACH = [
  '/',
  '/about',
  '/projects/project-1',
  '/experiments/experiment-1',
  '/extras/extra-1',
  '/system',
]

test.describe('link-preview tags', () => {
  for (const path of ONE_OF_EACH) {
    test(`${path} has its title, description, canonical address and patch image`, async ({
      page,
    }) => {
      await page.goto(path)
      const meta = (selector: string) => page.locator(selector).first().getAttribute('content')
      const title = await page.title()
      expect(await meta('meta[property="og:title"]')).toBe(title)
      expect(await meta('meta[name="twitter:title"]')).toBe(title)
      const description = await meta('meta[name="description"]')
      expect(description?.length).toBeGreaterThan(0)
      expect(await meta('meta[property="og:description"]')).toBe(description)
      expect(await meta('meta[property="og:image"]')).toMatch(/\/og\.png$/)
      expect(await meta('meta[property="og:image:width"]')).toBe('1200')
      expect(await meta('meta[property="og:image:height"]')).toBe('630')
      expect(await meta('meta[name="twitter:card"]')).toBe('summary_large_image')
      expect(await meta('meta[name="twitter:image"]')).toMatch(/\/og\.png$/)
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      expect(new URL(canonical ?? '').pathname).toBe(path)
      // Not launched yet: every page asks not to be listed.
      expect(await meta('meta[name="robots"]')).toMatch(/noindex/)
    })
  }

  test('the Person facts are on the home and About pages', async ({ page }) => {
    for (const path of ['/', '/about']) {
      await page.goto(path)
      const data = JSON.parse(
        (await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}',
      )
      expect(data).toMatchObject({
        '@type': 'Person',
        name: 'Diego Adrian Charca Flores',
        alternateName: 'Diegox',
      })
    }
  })
})

test.describe('crawl files', () => {
  test('/og.png is a 1200 × 630 PNG', async ({ request }) => {
    const response = await request.get('/og.png')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toBe('image/png')
    const png = await response.body()
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG')
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
  })

  test('/favicon.svg is served', async ({ request }) => {
    const response = await request.get('/favicon.svg')
    expect(response.status()).toBe(200)
    expect(await response.text()).toMatch(/^<svg/)
  })

  test('/robots.txt allows crawling and names no sitemap before launch', async ({ request }) => {
    const text = await (await request.get('/robots.txt')).text()
    expect(text).toMatch(/User-Agent: \*/i)
    expect(text).toMatch(/Allow: \//)
    expect(text).not.toMatch(/Sitemap:/i)
  })

  test('/sitemap.xml lists every page and nothing else', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text()
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1] ?? '').pathname)
    expect(paths).toEqual(sitePages.map((p) => p.path))
  })

  test('the forwards carry noindex and are not in the sitemap', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text()
    for (const path of ['/projects', '/experiments', '/extras']) {
      const html = await (await request.get(path)).text()
      expect(html).toMatch(/<meta name="robots" content="noindex/)
      expect(xml).not.toMatch(new RegExp(`${path}</loc>`))
    }
  })
})
