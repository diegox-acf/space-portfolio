import { Fragment, type ReactNode } from 'react'
import { formatMonth, machineMonth } from '../../lib/dates.ts'
import { safeHref } from '../../lib/links.ts'
import { InkLink } from '../ink-link.tsx'

export type Form = 'short' | 'full'

/** A month or year in a <time> element; placeholders are plain text. */
export function When({ value }: { value: string | number }) {
  const text = formatMonth(String(value))
  const machine = machineMonth(text) ?? (/^\d{4}$/.test(text) ? text : undefined)
  return machine ? <time dateTime={machine}>{text}</time> : <span>{text}</span>
}

/** A link from content: a placeholder or an unsafe address shows as text (V7). */
export function ContentLink({ href, children }: { href: string | undefined; children: ReactNode }) {
  const safe = safeHref(href)
  return safe ? (
    <InkLink href={safe}>{children}</InkLink>
  ) : (
    <span className="link-text">{children}</span>
  )
}

/** The card kicker: label caps in orangeInk. */
export function Kicker({ children }: { children: ReactNode }) {
  return <p className="kicker">{children}</p>
}

/** A short tile on the home page (drafts screen 10): a linked title and one or two lines. */
export function Tile({
  href,
  title,
  children,
}: {
  href?: string
  title: string
  children?: ReactNode
}) {
  return (
    <article className="tile">
      <h3 className="tile-title">{href ? <InkLink href={href}>{title}</InkLink> : title}</h3>
      {children}
    </article>
  )
}

/** The full card (docs/design/components.md › Content card). */
export function Card({
  kicker,
  title,
  level = 1,
  meta,
  children,
}: {
  kicker?: ReactNode
  title: string
  level?: 1 | 2
  meta?: ReactNode
  children?: ReactNode
}) {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <article className="card">
      {kicker ? <Kicker>{kicker}</Kicker> : null}
      <Heading className="card-title">{title}</Heading>
      {meta ? <p className="card-meta">{meta}</p> : null}
      {children}
    </article>
  )
}

/** A labelled part of a full card; left out when there is nothing to show. */
export function CardPart({
  label,
  level = 3,
  children,
}: {
  label: string
  /** One level under the card title: 2 under an h1 card, 3 under an h2 card. */
  level?: 2 | 3
  children: ReactNode
}) {
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <section className="card-part">
      <Heading className="card-part-label">{label}</Heading>
      {children}
    </section>
  )
}

/** ✦ bullets (highlights, shipped work, lessons). */
export function SparkList({ items }: { items: readonly string[] }) {
  return (
    <ul className="spark-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

/** Join the parts that exist with " · ". */
export function Dots({ parts }: { parts: ReactNode[] }) {
  const shown = parts.filter((part) => part !== undefined && part !== null && part !== '')
  return (
    <>
      {shown.map((part, i) => (
        <Fragment key={i}>
          {i > 0 ? ' · ' : null}
          <span>{part}</span>
        </Fragment>
      ))}
    </>
  )
}
