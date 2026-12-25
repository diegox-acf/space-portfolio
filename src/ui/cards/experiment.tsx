import type { Experiment } from '../../../content/schema.ts'
import { EXPERIMENT_KICKER, LINK_NAMES, SECTIONS } from '../../lib/labels.ts'
import { ChipList } from '../chip.tsx'
import { Card, ContentLink, Tile, When, type Form, type Level } from './parts.tsx'

/** An experiment: title, summary and year; the full card adds the stack and link. */
export function ExperimentCard({
  experiment,
  form,
  level = 1,
  titleId,
}: {
  experiment: Experiment
  form: Form
  level?: Level
  titleId?: string
}) {
  if (form === 'short') {
    return (
      <Tile href={`/experiments/${experiment.slug}`} title={experiment.title}>
        <p className="tile-line">{experiment.summary}</p>
        <p className="tile-meta">
          <When value={experiment.year} />
        </p>
      </Tile>
    )
  }
  return (
    <Card
      level={level}
      titleId={titleId}
      kicker={EXPERIMENT_KICKER}
      title={experiment.title}
      meta={<When value={experiment.year} />}
    >
      <p className="card-lead">{experiment.summary}</p>
      <ChipList items={experiment.stack} label={SECTIONS.stack} />
      {experiment.link ? (
        <p className="card-actions">
          <ContentLink href={experiment.link}>{LINK_NAMES.experiment}</ContentLink>
        </p>
      ) : null}
    </Card>
  )
}
