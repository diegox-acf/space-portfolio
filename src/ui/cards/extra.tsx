import type { Extra } from '../../../content/schema.ts'
import { EXTRA_KINDS, LINK_NAMES, SIGNAL, extraKicker } from '../../lib/labels.ts'
import { Card, ContentLink, Dots, Tile, When, type Form, type Level } from './parts.tsx'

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
          <Dots parts={[EXTRA_KINDS[extra.kind], <When key="d" value={extra.date} />]} />
        </p>
      </Tile>
    )
  }
  return (
    <Card
      level={level}
      titleId={titleId}
      kicker={extraKicker(extra.kind)}
      title={extra.title}
      meta={<Dots parts={[extra.issuer, <When key="d" value={extra.date} />]} />}
    >
      <p className="card-lead">{extra.summary}</p>
      {extra.signal ? <p>{SIGNAL}</p> : null}
      {extra.link ? (
        <p className="card-actions">
          <ContentLink href={extra.link}>{LINK_NAMES.extra}</ContentLink>
        </p>
      ) : null}
    </Card>
  )
}
