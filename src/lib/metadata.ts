import type { Metadata } from 'next'
import { profile } from '../../content/index.ts'
import { unbracket } from '../../content/placeholder.ts'
import { site } from '../../content/site.ts'

/** "About · Diegox"; the home page is "Diegox · Diego Adrian Charca Flores" (contracts/routes.md). */
export function pageTitle(page?: string): string {
  return page ? `${page} · ${profile.nickname}` : `${profile.nickname} · ${profile.fullName}`
}

/** May search engines list the page? Only after launch, and never the forwards or the 404 (FR-025). */
export function robotsFor(indexable: boolean, launched: boolean = site.launched) {
  return { index: indexable && launched, follow: true }
}

/** The one preview image: the mission patch (research R7). */
const OG_IMAGE = {
  url: '/og.png',
  width: 1200,
  height: 630,
  alt: `${profile.fullName} mission patch`,
}

type PageInput = {
  /** The page's address, as in contracts/routes.md. */
  path: string
  /** The page's own title; leave out for the home page. */
  title?: string
  description: string
}

/**
 * Everything a page needs for search and link previews (FR-023). A page's metadata replaces the
 * layout's openGraph, twitter and robots blocks whole, so every page sets all of them here.
 */
export function pageMetadata({ path, title, description }: PageInput): Metadata {
  const fullTitle = pageTitle(title)
  const text = unbracket(description)
  return {
    title: fullTitle,
    description: text,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      url: path,
      title: fullTitle,
      description: text,
      siteName: profile.nickname,
      locale: 'en_US',
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: text,
      images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }],
    },
    robots: robotsFor(true),
  }
}

/** For the forwards and the 404 page: a title and never listed. */
export function hiddenPageMetadata(title: string): Metadata {
  return { title: pageTitle(title), robots: robotsFor(false) }
}
