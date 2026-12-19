import { isPlaceholder } from '../../content/placeholder.ts'
import type { Profile } from '../../content/schema.ts'

/**
 * Machine-readable facts about Diego (FR-024): search engines learn that the nickname and the full
 * name are the same person. Only real https profile links go in sameAs.
 */
export function personJsonLd(profile: Profile, url: string) {
  const sameAs = profile.links
    .map((link) => link.href)
    .filter((href) => href.startsWith('https://') && !isPlaceholder(href))
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.fullName,
    alternateName: profile.nickname,
    url,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  }
}

/** JSON for a script tag: `<` is escaped, so the text can never close the tag. */
export function jsonLdText(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
