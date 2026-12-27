import { Fragment, type ReactNode } from 'react'
import { formatMonth, machineDate } from '../../lib/dates.ts'
import { safeHref } from '../../lib/links.ts'
import { InkLink } from '../ink-link.tsx'

export type Form = 'short' | 'full'

/** Heading levels: a page's card starts at 1 or 2, the landing card's at 2 (landing-dom.md). */
export type Level = 1 | 2 | 3 | 4
export const HEADINGS = { 1: 'h1', 2: 'h2', 3: 'h3', 4: 'h4' } as const
export const under = (level: Level): Level => (level < 4 ? ((level + 1) as Level) : 4)

/** A year, month or day in a <time> element; placeholders are plain text. */
export function When({ value }: { value: string | number }) {
  const text = formatMonth(String(value))
  const machine = machineDate(text)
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
export function Kicker({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p className="kicker" id={id}>
      {children}
    </p>
  )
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
  titleId,
  kickerId,
  meta,
  stamp,
  children,
}: {
  kicker?: ReactNode
  title: string
  level?: Level
  /** Names a dialog and takes its first focus (the landing card). */
  titleId?: string
  /** Reads the kicker with the title: for one that says more than where the card is. */
  kickerId?: string
  meta?: ReactNode
  /** Beside the title, or under it without room (feature 007, D-124). */
  stamp?: ReactNode
  children?: ReactNode
}) {
  const Heading = HEADINGS[level]
  const head = (
    <>
      <Heading
        className="card-title"
        id={titleId}
        tabIndex={titleId ? -1 : undefined}
        aria-describedby={kickerId}
      >
        {title}
      </Heading>
      {meta ? <p className="card-meta">{meta}</p> : null}
    </>
  )
  return (
    <article className="card">
      {kicker ? <Kicker id={kickerId}>{kicker}</Kicker> : null}
      {stamp ? (
        <div className="card-head">
          <div>{head}</div>
          <p className="card-stamp">{stamp}</p>
        </div>
      ) : (
        head
      )}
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
  /** One level under the card title. */
  level?: Level
  children: ReactNode
}) {
  const Heading = HEADINGS[level]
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
