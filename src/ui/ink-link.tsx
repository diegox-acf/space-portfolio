import Link from 'next/link'
import type { ReactNode } from 'react'
import { isExternal, safeHref } from '../lib/links.ts'

type Props = {
  href: string
  children: ReactNode
  className?: string
  current?: boolean
}

/**
 * A link: always underlined (1 px), with the 2.5 px line drawn in on hover and focus (L1, D-051).
 * Every address passes the V7 rule here; anything else shows as text. Site links use next/link
 * without prefetching; other addresses are plain anchors.
 */
export function InkLink({ href, children, className = '', current }: Props) {
  const safe = safeHref(href)
  if (!safe) return <span className="link-text">{children}</span>
  const classes = `ink-link ${className}`
  if (isExternal(safe)) {
    return (
      <a href={safe} className={classes}>
        {children}
      </a>
    )
  }
  return (
    <Link
      href={safe}
      prefetch={false}
      className={classes}
      aria-current={current ? 'page' : undefined}
    >
      {children}
    </Link>
  )
}
