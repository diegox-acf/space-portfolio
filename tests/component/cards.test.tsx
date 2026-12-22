import { render, screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type {
  DevNullEntry,
  Experiment,
  Extra,
  NowItem,
  Profile,
  Project,
  Role,
} from '../../content/schema.ts'
import { AboutCard } from '../../src/ui/cards/about.tsx'
import { ContactLinks } from '../../src/ui/cards/contact-links.tsx'
import { DevNullCard } from '../../src/ui/cards/dev-null-entry.tsx'
import { ExperimentCard } from '../../src/ui/cards/experiment.tsx'
import { ExtraCard } from '../../src/ui/cards/extra.tsx'
import { NowCard } from '../../src/ui/cards/now-item.tsx'
import { ProjectCard } from '../../src/ui/cards/project.tsx'
import { RoleCard } from '../../src/ui/cards/role.tsx'
import { StackGroup } from '../../src/ui/cards/stack-group.tsx'

const project: Project = {
  slug: 'billing-api',
  title: 'Billing API',
  tagline: 'Invoices for every plan',
  date: '2025-06',
  scope: 'M',
  scopeNote: 'Team of 4',
  role: 'Backend lead',
  stack: ['Go', 'AWS'],
  summary: 'Built the **billing** service.',
  highlights: ['Cut invoice time in half', 'Zero downtime migration'],
  moons: [{ name: 'Webhooks', description: 'Retries with backoff' }],
  links: { live: 'https://billing.example.com', repo: '[Repository URL]' },
  media: { src: '/media/billing.webp', alt: 'The billing dashboard', kind: 'image' },
}
const bare: Project = {
  ...project,
  slug: 'bare',
  moons: [],
  links: {},
  media: undefined,
}
const next: Project = { ...project, slug: 'older-one', title: 'Older One' }

describe('ProjectCard', () => {
  test('short form (FR-032): title linked to its page, tagline and date only', () => {
    render(<ProjectCard project={project} form="short" />)
    expect(screen.getByRole('link', { name: 'Billing API' })).toHaveAttribute(
      'href',
      '/projects/billing-api',
    )
    expect(screen.getByText('Invoices for every plan')).toBeInTheDocument()
    expect(screen.getByText('2025-06')).toBeInTheDocument()
    expect(screen.queryByText('Cut invoice time in half')).toBeNull()
    expect(screen.queryByText('Backend lead')).toBeNull()
  })

  test('full form shows everything: meta, body, highlights, sub-features, stack and links', () => {
    render(<ProjectCard project={project} form="full" next={next} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Billing API' })).toBeInTheDocument()
    expect(screen.getByText('Backend lead')).toBeInTheDocument()
    expect(screen.getByText('Team of 4')).toBeInTheDocument()
    expect(screen.getByText('billing').tagName).toBe('STRONG')
    expect(screen.getByText('Cut invoice time in half')).toBeInTheDocument()
    expect(screen.getByText('Webhooks')).toBeInTheDocument()
    expect(screen.getByText('Go')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Live/ })).toHaveAttribute(
      'href',
      'https://billing.example.com',
    )
  })

  test('a placeholder link address is shown as text, not as a link', () => {
    render(<ProjectCard project={project} form="full" />)
    expect(screen.queryByRole('link', { name: /Repository/ })).toBeNull()
    expect(screen.getByText(/Repository/)).toBeInTheDocument()
  })

  test('real media is an image with its alt text', () => {
    render(<ProjectCard project={project} form="full" />)
    expect(screen.getByRole('img', { name: 'The billing dashboard' })).toHaveAttribute(
      'src',
      '/media/billing.webp',
    )
  })

  test('placeholder media draws the dashed slot (D-054)', () => {
    const media = { src: '[screenshot]', alt: '[Screenshot description]', kind: 'image' } as const
    const { container } = render(<ProjectCard project={{ ...project, media }} form="full" />)
    expect(container.querySelector('.media-slot')).not.toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })

  test('missing optional parts leave no empty label or gap (edge case)', () => {
    const { container } = render(<ProjectCard project={bare} form="full" />)
    expect(screen.queryByText(/Sub-features/i)).toBeNull()
    expect(screen.queryByText(/^Links$/i)).toBeNull()
    expect(container.querySelector('.media-slot, figure')).toBeNull()
  })

  test('the full card ends with "Next project →" to the project it is given (FR-033)', () => {
    render(<ProjectCard project={project} form="full" next={next} />)
    expect(screen.getByRole('link', { name: /Next project/ })).toHaveAttribute(
      'href',
      '/projects/older-one',
    )
  })

  test('no next project, no link', () => {
    render(<ProjectCard project={project} form="full" />)
    expect(screen.queryByRole('link', { name: /Next project/ })).toBeNull()
  })
})

describe('the other cards, short form (FR-032)', () => {
  test('experiment: title, summary and year', () => {
    const experiment: Experiment = {
      slug: 'exp-1',
      title: 'Ray tracer',
      summary: 'A weekend ray tracer.',
      year: 2024,
      stack: ['Go'],
    }
    render(<ExperimentCard experiment={experiment} form="short" />)
    expect(screen.getByRole('link', { name: 'Ray tracer' })).toHaveAttribute(
      'href',
      '/experiments/exp-1',
    )
    expect(screen.getByText('A weekend ray tracer.')).toBeInTheDocument()
    expect(screen.getByText('2024')).toBeInTheDocument()
  })

  test('extra: title, kind and date', () => {
    const extra: Extra = {
      slug: 'cert',
      kind: 'certification',
      title: 'AWS SA',
      issuer: 'AWS',
      date: '2025-02',
      summary: 'Architecture.',
    }
    render(<ExtraCard extra={extra} form="short" />)
    expect(screen.getByRole('link', { name: 'AWS SA' })).toHaveAttribute('href', '/extras/cert')
    expect(screen.getByText(/certification/i)).toBeInTheDocument()
    expect(screen.getByText('2025-02')).toBeInTheDocument()
    expect(screen.queryByText('Architecture.')).toBeNull()
  })

  test('role: one line with title, company and dates', () => {
    const role: Role = {
      slug: 'role-1',
      company: 'Acme',
      title: 'Engineer',
      start: '2021-03',
      end: 'present',
      summary: 'x',
      shipped: ['Shipped A'],
      stack: [],
      patch: { motto: 'Onward', color: 'teal' },
    }
    render(<RoleCard role={role} form="short" />)
    expect(screen.getByText(/Engineer/)).toBeInTheDocument()
    expect(screen.getByText(/Acme/)).toBeInTheDocument()
    expect(screen.getByText('2021-03 – present')).toBeInTheDocument()
    expect(screen.queryByText('Shipped A')).toBeNull()
  })

  test('now and /dev/null: names only', () => {
    const item: NowItem = {
      slug: 'now-1',
      title: 'Rust',
      kind: 'learning',
      started: '2026-10',
      note: 'Because.',
    }
    const entry: DevNullEntry = {
      slug: 'old',
      name: 'Old app',
      years: '2021',
      whyAbandoned: 'Bored.',
      lessons: ['L'],
    }
    render(
      <>
        <NowCard item={item} form="short" />
        <DevNullCard entry={entry} form="short" />
      </>,
    )
    expect(screen.getByText('Rust')).toBeInTheDocument()
    expect(screen.getByText('Old app')).toBeInTheDocument()
    expect(screen.queryByText('Because.')).toBeNull()
    expect(screen.queryByText('Bored.')).toBeNull()
  })

  test('stack: one group lists its technologies as chips', () => {
    render(
      <StackGroup
        title="Core"
        items={[
          { name: 'Java', category: 'language', tier: 'core' },
          { name: 'React', category: 'frontend', tier: 'core' },
        ]}
      />,
    )
    const list = screen.getByRole('list')
    expect(within(list).getByText('Java')).toBeInTheDocument()
    expect(within(list).getByText('React')).toBeInTheDocument()
  })
})

describe('about and contact', () => {
  const profile: Profile = {
    fullName: 'Diego Adrian Charca Flores',
    nickname: 'Diegox',
    tagline: { lead: 'Software developer', phrases: ['builds things', '[Java backends]'] },
    bio: 'I build *systems*.',
    careerStartYear: '[YEAR]',
    links: [
      { label: 'Email', href: 'mailto:hi@example.com', kind: 'email' },
      { label: 'GitHub', href: '[GitHub URL]', kind: 'github' },
    ],
  }

  test('about shows the bio', () => {
    render(<AboutCard profile={profile} form="short" />)
    expect(screen.getByText('systems').tagName).toBe('EM')
  })

  test.each(['short', 'full'] as const)(
    'about (%s) shows the lead and every tagline phrase in one line (D-066)',
    (form) => {
      const { container } = render(<AboutCard profile={profile} form={form} />)
      const line = container.querySelector('.about-tagline')
      expect(line).toHaveTextContent('Software developer · builds things · [Java backends]')
      expect(line?.querySelector('.about-tagline-lead')).toHaveTextContent('Software developer')
    },
  )

  test('contact lists every link; a placeholder address is text', () => {
    render(<ContactLinks links={profile.links} />)
    expect(screen.getByRole('link', { name: /Email/ })).toHaveAttribute(
      'href',
      'mailto:hi@example.com',
    )
    expect(screen.queryByRole('link', { name: /GitHub/ })).toBeNull()
    expect(screen.getByText(/GitHub/)).toBeInTheDocument()
  })
})
