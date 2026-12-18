import type { MetadataRoute } from 'next'
import { sitePages } from './site-map.ts'

/**
 * robots.txt (contracts/routes.md › Files): crawling is always allowed, because a blocked crawler
 * never sees a page's noindex. The sitemap is named only after launch.
 */
export function robotsRules(launched: boolean, url: string): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    ...(launched ? { sitemap: new URL('/sitemap.xml', url).href } : {}),
  }
}

/** A page's full address, written the way Next.js writes the canonical tag: no slash after the home page. */
export const fullAddress = (path: string, url: string) => new URL(path, url).href.replace(/\/$/, '')

/** Every page in the map, as full addresses (FR-024). The forwards and the 404 are not pages. */
export function sitemapEntries(url: string): MetadataRoute.Sitemap {
  return sitePages.map((page) => ({ url: fullAddress(page.path, url) }))
}
