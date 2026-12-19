import type { DevNullEntry } from '../../../content/schema.ts'
import { Card, CardPart, Dots, SparkList, type Form } from './parts.tsx'

/** A project that fell in: the name on the home page; the full entry on the /dev/null page. */
export function DevNullCard({ entry, form }: { entry: DevNullEntry; form: Form }) {
  if (form === 'short') return <span className="name-pill">{entry.name}</span>
  return (
    <Card
      level={2}
      kicker="Fell in"
      title={entry.name}
      meta={
        <Dots
          parts={[entry.years, entry.lastCommit ? `last commit ${entry.lastCommit}` : undefined]}
        />
      }
    >
      <p className="card-lead">{entry.whyAbandoned}</p>
      <CardPart label="Lessons">
        <SparkList items={entry.lessons} />
      </CardPart>
    </Card>
  )
}
