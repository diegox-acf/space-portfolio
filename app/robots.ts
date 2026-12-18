import type { MetadataRoute } from 'next'
import { site } from '../content/site.ts'
import { robotsRules } from '../src/lib/crawl.ts'

export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return robotsRules(site.launched, site.url)
}
