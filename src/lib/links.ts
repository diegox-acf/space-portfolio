import { isPlaceholder } from '../../content/placeholder.ts'

/**
 * The address a link may use, or undefined when it must show as text:
 * https:, mailto: and site paths only (data-model.md › Rules V7); a placeholder is never a link.
 */
export function safeHref(href: string | undefined): string | undefined {
  if (!href || isPlaceholder(href)) return undefined
  if (href.startsWith('https://') || href.startsWith('mailto:')) return href
  // A site path; a second slash or a backslash would make it another host (/\evil.com).
  if (/^\/(?![/\\])[^\s\\]*$/.test(href)) return href
  return undefined
}

/** True for an address that leaves this site. */
export const isExternal = (href: string) => !href.startsWith('/')
