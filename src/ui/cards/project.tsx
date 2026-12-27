import { isPlaceholder } from '../../../content/placeholder.ts'
import type { Project } from '../../../content/schema.ts'
import { FROM_NOW, PROJECT_LINKS, SECTIONS } from '../../lib/labels.ts'
import { ButtonLink } from '../button.tsx'
import { ChipList } from '../chip.tsx'
import { Markdown } from '../markdown.tsx'
import {
  Card,
  CardPart,
  ContentLink,
  Dots,
  SparkList,
  Tile,
  under,
  When,
  type Form,
  type Level,
} from './parts.tsx'

function Media({ media }: { media: NonNullable<Project['media']> }) {
  if (isPlaceholder(media.src)) {
    return (
      <div className="media-slot" role="img" aria-label={media.alt}>
        <span aria-hidden="true">{media.kind === 'clip' ? '[clip]' : '[screenshot]'}</span>
      </div>
    )
  }
  return (
    <figure className="media">
      {media.kind === 'clip' ? (
        <video src={media.src} aria-label={media.alt} controls muted playsInline preload="none" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- static export: no image optimisation
        <img src={media.src} alt={media.alt} loading="lazy" decoding="async" />
      )}
    </figure>
  )
}

/** A project: short tile on the home page, full card on its own page (FR-032, FR-033). */
export function ProjectCard({
  project,
  form,
  kicker,
  next,
  startedOnNow,
  level = 1,
  titleId,
}: {
  project: Project
  form: Form
  /** The mission it is: "Venus · orbiter mission" (FR-028). */
  kicker?: string
  next?: Project
  /** The month it appeared on /now, if it did: the stamp (feature 007, FR-015). */
  startedOnNow?: string
  level?: Level
  titleId?: string
}) {
  const href = `/projects/${project.slug}`
  if (form === 'short') {
    return (
      <Tile href={href} title={project.title}>
        <p className="tile-line">{project.tagline}</p>
        <p className="tile-meta">
          <When value={project.date} />
        </p>
      </Tile>
    )
  }
  const links = PROJECT_LINKS.filter(([key]) => project.links[key] !== undefined)
  return (
    <Card
      level={level}
      titleId={titleId}
      kicker={kicker}
      title={project.title}
      meta={
        <Dots parts={[<When key="d" value={project.date} />, project.role, project.scopeNote]} />
      }
      stamp={
        startedOnNow ? (
          <>
            {FROM_NOW} <When value={startedOnNow} />
          </>
        ) : null
      }
    >
      <p className="card-lead">{project.tagline}</p>
      {project.media ? <Media media={project.media} /> : null}
      <Markdown>{project.summary}</Markdown>
      <CardPart level={under(level)} label={SECTIONS.highlights}>
        <SparkList items={project.highlights} />
      </CardPart>
      {project.instruments.length > 0 ? (
        <CardPart level={under(level)} label={SECTIONS.instruments}>
          <ul className="instrument-list">
            {project.instruments.map((instrument) => (
              <li key={instrument.name}>
                <span className="instrument-name">{instrument.name}</span> {instrument.description}
              </li>
            ))}
          </ul>
        </CardPart>
      ) : null}
      <ChipList items={project.stack} label={SECTIONS.stack} />
      {links.length > 0 ? (
        <CardPart level={under(level)} label={SECTIONS.links}>
          <ul className="link-row">
            {links.map(([key, label]) => (
              <li key={key}>
                <ContentLink href={project.links[key]}>{label}</ContentLink>
              </li>
            ))}
          </ul>
        </CardPart>
      ) : null}
      {next ? (
        <p className="card-actions">
          <ButtonLink href={`/projects/${next.slug}`} variant="primary" small>
            Next project<span className="sr-only">: {next.title}</span>{' '}
            <span aria-hidden="true">→</span>
          </ButtonLink>
        </p>
      ) : null}
    </Card>
  )
}
