import type { DevNullEntry } from '../../../content/schema.ts'
import { FELL_IN, SECTIONS, lastCommit } from '../../lib/labels.ts'
import { Card, CardPart, Dots, SparkList, under, type Form, type Level } from './parts.tsx'

/**
 * A project that fell in: the name on the home page; the full entry on the /dev/null page and,
 * one level down, on the black hole's card, whose title already says that they fell in.
 */
export function DevNullCard({
  entry,
  form,
  level = 2,
}: {
  entry: DevNullEntry
  form: Form
  level?: Level
}) {
  if (form === 'short') return <span className="name-pill">{entry.name}</span>
  return (
    <Card
      level={level}
      kicker={level === 2 ? FELL_IN : undefined}
      title={entry.name}
      meta={<Dots parts={[entry.years, lastCommit(entry.lastCommit)]} />}
    >
      <p className="card-lead">{entry.whyAbandoned}</p>
      <CardPart label={SECTIONS.lessons} level={under(level)}>
        <SparkList items={entry.lessons} />
      </CardPart>
    </Card>
  )
}
