import * as content from '../../../content/index.ts'
import type { Profile } from '../../../content/schema.ts'
import { AboutCard } from '../../ui/cards/about.tsx'
import { ContactLinks } from '../../ui/cards/contact-links.tsx'
import { DevNullCard } from '../../ui/cards/dev-null-entry.tsx'
import { ExperimentCard } from '../../ui/cards/experiment.tsx'
import { ExtraCard } from '../../ui/cards/extra.tsx'
import { NowCard } from '../../ui/cards/now-item.tsx'
import { ProjectCard } from '../../ui/cards/project.tsx'
import { RoleCard } from '../../ui/cards/role.tsx'
import { ChipList } from '../../ui/chip.tsx'
import { HomeSection, TileGrid } from './section.tsx'

export type HomeContent = {
  profile: Profile
  projects: typeof content.projects
  experiments: typeof content.experiments
  roles: typeof content.roles
  coreStack: typeof content.coreStack
  extras: typeof content.extras
  nowItems: typeof content.nowItems
  devNull: typeof content.devNull
}

const siteContent: HomeContent = content

/** The nine home sections in their short forms (FR-032); a type with no entries is left out. */
export function HomeSections({ content: c = siteContent }: { content?: HomeContent }) {
  const { profile, projects, experiments, roles, coreStack, extras, nowItems, devNull } = c
  return (
    <>
      <HomeSection id="about" title="About" more={{ href: '/about', label: 'More about me' }}>
        <AboutCard profile={profile} form="short" />
      </HomeSection>

      {projects.length > 0 ? (
        <HomeSection id="projects" title="Projects">
          <TileGrid>
            {projects.map((project) => (
              <ProjectCard key={project.slug} project={project} form="short" />
            ))}
          </TileGrid>
        </HomeSection>
      ) : null}

      {experiments.length > 0 ? (
        <HomeSection id="experiments" title="Experiments">
          <TileGrid>
            {experiments.map((experiment) => (
              <ExperimentCard key={experiment.slug} experiment={experiment} form="short" />
            ))}
          </TileGrid>
        </HomeSection>
      ) : null}

      {roles.length > 0 ? (
        <HomeSection
          id="experience"
          title="Experience"
          more={{ href: '/experience', label: 'The full mission log' }}
        >
          <ul className="role-list">
            {roles.map((role) => (
              <li key={role.slug}>
                <RoleCard role={role} form="short" />
              </li>
            ))}
          </ul>
        </HomeSection>
      ) : null}

      {coreStack.length > 0 ? (
        <HomeSection id="stack" title="Stack" more={{ href: '/stack', label: 'The whole stack' }}>
          <ChipList items={coreStack.map((item) => item.name)} label="Core technologies" />
        </HomeSection>
      ) : null}

      {extras.length > 0 ? (
        <HomeSection id="extras" title="Extras">
          <TileGrid>
            {extras.map((extra) => (
              <ExtraCard key={extra.slug} extra={extra} form="short" />
            ))}
          </TileGrid>
        </HomeSection>
      ) : null}

      {nowItems.length > 0 ? (
        <HomeSection id="now" title="Now" more={{ href: '/now', label: 'What I am on now' }}>
          <ul className="name-list">
            {nowItems.map((item) => (
              <li key={item.slug}>
                <NowCard item={item} form="short" />
              </li>
            ))}
          </ul>
        </HomeSection>
      ) : null}

      {devNull.length > 0 ? (
        <HomeSection
          id="dev-null"
          title="/dev/null"
          more={{ href: '/dev/null', label: 'Things that fell in' }}
        >
          <ul className="name-list">
            {devNull.map((entry) => (
              <li key={entry.slug}>
                <DevNullCard entry={entry} form="short" />
              </li>
            ))}
          </ul>
        </HomeSection>
      ) : null}

      <HomeSection id="contact" title="Contact" more={{ href: '/contact', label: 'Contact page' }}>
        <ContactLinks links={profile.links} />
      </HomeSection>
    </>
  )
}
