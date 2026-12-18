import type { MetadataRoute } from 'next'
import { site } from '../content/site.ts'
import { sitemapEntries } from '../src/lib/crawl.ts'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(site.url)
}
