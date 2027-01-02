'use client'

// What each place's card holds (FR-023): the same content as its plain page, through the same
// components, one heading level down.
import { useMemo } from 'react'
import {
  devNull,
  experimentBySlug,
  extraBySlug,
  nowItems,
  nowUpdatedAt,
  profile,
  projectBySlug,
  projects,
  roles,
  shippedFrom,
  stack,
} from '../../../../content/index.ts'
import { STACK_TIERS } from '../../../lib/labels.ts'
import { nowRead } from '../../../lib/now-read.ts'
import { PLANET_404 } from '../../../lib/planet-404.ts'
import { missionFor } from '../../../lib/missions.ts'
import { voidStore } from '../../../state/void-store.ts'
import { EmptyNote } from '../../../plain/empty-note.tsx'
import { SeenNow } from '../../../plain/seen-now.tsx'
import { AboutCard } from '../../../ui/cards/about.tsx'
import { ContactLinks } from '../../../ui/cards/contact-links.tsx'
import { DevNullCard } from '../../../ui/cards/dev-null-entry.tsx'
import { ExperimentCard } from '../../../ui/cards/experiment.tsx'
import { ExtraCard } from '../../../ui/cards/extra.tsx'
import { NowCard } from '../../../ui/cards/now-item.tsx'
import { Card, When } from '../../../ui/cards/parts.tsx'
import { ProjectCard } from '../../../ui/cards/project.tsx'
import { StackGroup } from '../../../ui/cards/stack-group.tsx'
import { VoidFeed } from '../../../ui/void-feed.tsx'
import { LostFound } from './lost-found.tsx'
import { RoleTabs } from './role-tabs.tsx'
import { Transmission } from './transmission.tsx'

/** The heading that names the dialog and takes its first focus. */
export const TITLE_ID = 'land-title'
const title = { level: 2, titleId: TITLE_ID } as const

function Contact() {
  const email = profile.links.find((link) => link.kind === 'email')
  const rest = profile.links.filter((link) => link !== email)
  return (
    <Card {...title} kicker="Earth · home · contact" title="Contact">
      {email ? <Transmission link={email} /> : null}
      {rest.length > 0 ? <ContactLinks links={rest} /> : null}
    </Card>
  )
}

function Stack() {
  return (
    <Card {...title} kicker="Satellites around Earth · stack" title="Stack">
      {stack.length === 0 ? <EmptyNote /> : null}
      {STACK_TIERS.map(([tier, name]) => (
        <StackGroup
          key={tier}
          title={name}
          items={stack.filter((item) => item.tier === tier)}
          level={3}
        />
      ))}
    </Card>
  )
}

function Now() {
  return (
    <Card
      {...title}
      kickerId="land-now-updated"
      kicker={
        <>
          Comet · now · updated <When value={nowUpdatedAt} />
        </>
      }
      title="Passing through"
    >
      {nowItems.length === 0 ? <EmptyNote /> : null}
      {nowItems.map((item) => (
        <NowCard key={item.slug} item={item} form="full" level={3} />
      ))}
    </Card>
  )
}

const feedVoid = (text: string) => voidStore().getState().feed(text)

function DevNull() {
  return (
    <Card {...title} kicker="/dev/null" title="Things that fell in">
      {devNull.length === 0 ? <EmptyNote>Nothing has fallen in yet.</EmptyNote> : null}
      {devNull.map((entry) => (
        <DevNullCard key={entry.slug} entry={entry} form="full" level={3} />
      ))}
      <VoidFeed feed={feedVoid} />
    </Card>
  )
}

/** The card of the destination at `id`: reading it may say something about /now (FR-024). */
export function CardContents({ id }: { id: string }) {
  const read = useMemo(() => nowRead(id), [id])
  return (
    <>
      <Contents id={id} />
      <SeenNow read={read} />
    </>
  )
}

/** The content of the destination at `id`, or nothing for an address without a card. */
function Contents({ id }: { id: string }) {
  switch (id) {
    case '/about':
      return <AboutCard profile={profile} form="full" kicker="The sun · about" titleId={TITLE_ID} />
    case '/contact':
      return <Contact />
    case '/experience':
      return (
        <Card {...title} kicker="Space station in Earth orbit · experience" title="Mission log">
          {roles.length === 0 ? <EmptyNote /> : <RoleTabs roles={roles} />}
        </Card>
      )
    case '/stack':
      return <Stack />
    case '/now':
      return <Now />
    case '/dev/null':
      return <DevNull />
    case PLANET_404:
      return <LostFound titleId={TITLE_ID} />
  }
  const [, group, slug = ''] = id.split('/')
  if (group === 'projects') {
    const project = projectBySlug(slug)
    return project ? (
      <ProjectCard
        project={project}
        form="full"
        kicker={missionFor(projects, slug)?.kicker}
        startedOnNow={shippedFrom(slug)[0]?.started}
        {...title}
      />
    ) : null
  }
  if (group === 'experiments') {
    const experiment = experimentBySlug(slug)
    return experiment ? <ExperimentCard experiment={experiment} form="full" {...title} /> : null
  }
  if (group === 'extras') {
    const extra = extraBySlug(slug)
    return extra ? <ExtraCard extra={extra} form="full" {...title} /> : null
  }
  return null
}
