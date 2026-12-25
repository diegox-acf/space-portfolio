import type { DevNullEntry } from '../../../content/schema.ts'
import { FELL_IN, SECTIONS, lastCommit } from '../../lib/labels.ts'
import { Card, CardPart, Dots, SparkList, type Form } from './parts.tsx'

/** A project that fell in: the name on the home page; the full entry on the /dev/null page. */
export function DevNullCard({ entry, form }: { entry: DevNullEntry; form: Form }) {
  if (form === 'short') return <span className="name-pill">{entry.name}</span>
  return (
    <Card
      level={2}
      kicker={FELL_IN}
      title={entry.name}
      meta={<Dots parts={[entry.years, lastCommit(entry.lastCommit)]} />}
    >
      <p className="card-lead">{entry.whyAbandoned}</p>
      <CardPart label={SECTIONS.lessons}>
        <SparkList items={entry.lessons} />
      </CardPart>
    </Card>
  )
}
