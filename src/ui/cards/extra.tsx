import type { Extra } from '../../../content/schema.ts'
import { Card, ContentLink, Dots, Tile, When, type Form, type Level } from './parts.tsx'

const KIND: Record<Extra['kind'], string> = {
  certification: 'Certification',
  talk: 'Talk',
  'open-source': 'Open source',
  writing: 'Writing',
  award: 'Award',
  other: 'Other',
}

/** An extra: title, kind and date; the full card adds the issuer, summary and link. */
export function ExtraCard({
  extra,
  form,
  level = 1,
  titleId,
}: {
  extra: Extra
  form: Form
  level?: Level
  titleId?: string
}) {
  if (form === 'short') {
    return (
      <Tile href={`/extras/${extra.slug}`} title={extra.title}>
        <p className="tile-meta">
          <Dots parts={[KIND[extra.kind], <When key="d" value={extra.date} />]} />
        </p>
      </Tile>
    )
  }
  return (
    <Card
      level={level}
      titleId={titleId}
      kicker={`${KIND[extra.kind]} · probe`}
      title={extra.title}
      meta={<Dots parts={[extra.issuer, <When key="d" value={extra.date} />]} />}
    >
      <p className="card-lead">{extra.summary}</p>
      {extra.link ? (
        <p className="card-actions">
          <ContentLink href={extra.link}>Open</ContentLink>
        </p>
      ) : null}
    </Card>
  )
}
