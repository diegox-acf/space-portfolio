import { profile } from '../../content/index.ts'
import { site } from '../../content/site.ts'
import { jsonLdText, personJsonLd } from '../lib/json-ld.ts'

/** The Person facts as JSON-LD. The page policy allows it by hash, like every inline script. */
export function PersonJsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdText(personJsonLd(profile, site.url)) }}
    />
  )
}
