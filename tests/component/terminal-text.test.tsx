import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, test } from 'vitest'
import AboutPage from '../../app/about/page.tsx'
import ColophonPage from '../../app/colophon/page.tsx'
import ContactPage from '../../app/contact/page.tsx'
import DevNullPage from '../../app/dev/null/page.tsx'
import ExperiencePage from '../../app/experience/page.tsx'
import ExperimentPage from '../../app/experiments/[slug]/page.tsx'
import ExtraPage from '../../app/extras/[slug]/page.tsx'
import NowPage from '../../app/now/page.tsx'
import ProjectPage from '../../app/projects/[slug]/page.tsx'
import StackPage from '../../app/stack/page.tsx'
import {
  experiments,
  extras,
  nowItems,
  nowUpdatedAt,
  projects,
  roles,
  stack,
} from '../../content/index.ts'
import type { Experiment, Extra, Project } from '../../content/schema.ts'
import { lineText, type Line } from '../../src/terminal/lines.ts'
import {
  colophonText,
  experimentText,
  extraText,
  placeText,
  projectText,
} from '../../src/terminal/place-text.ts'
import { buildTree, HIDDEN_PLACE } from '../../src/terminal/tree.ts'
import { PLANET_NAME } from '../../src/lib/planet-404.ts'
import { LostFound } from '../../src/universe/system/card/lost-found.tsx'
import { LandCard } from '../../src/universe/system/card/land-card.tsx'
import { ExperimentCard } from '../../src/ui/cards/experiment.tsx'
import { ExtraCard } from '../../src/ui/cards/extra.tsx'
import { ProjectCard } from '../../src/ui/cards/project.tsx'

// `cat` says what the plain page says, and nothing else (data-model.md › Place text). What only one
// side has is listed in contracts/shell.md › Tests; nothing else is skipped.
const tree = buildTree({ projects, experiments, extras, roles, stack, nowItems })
const escape = (text: string) => text.replace(/[[\]]/g, '\\$&')
const flat = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim()

/** Every string the page shows, and the words of its pictures. */
async function pageStrings(page: ReactNode | Promise<ReactNode>) {
  const { container } = render(<>{await page}</>)
  // Only the page has these: its intro line, the mission patch, the field, the next project.
  container
    .querySelectorAll('.page-lead, .void-feed, svg, script, .card-actions a[href^="/projects/"]')
    .forEach((el) => el.remove())
  const strings: string[] = []
  const walk = (node: Node) => {
    if (node instanceof Element) {
      const words = node.getAttribute('alt') ?? node.getAttribute('aria-label')
      if (words) strings.push(flat(words))
      if (node.getAttribute('aria-hidden') === 'true') return
    }
    if (node.nodeType === Node.TEXT_NODE && flat(node.textContent))
      strings.push(flat(node.textContent))
    node.childNodes.forEach(walk)
  }
  walk(container)
  return strings
}

/** Without the addresses after links. */
const printed = (lines: Line[]) =>
  lines.map((line) => {
    if (line.kind !== 'text') return lineText(line)
    return line.parts
      .filter((part, i) => {
        const before = line.parts.slice(0, i).find((p) => typeof p !== 'string' && 'href' in p)
        return !(typeof part === 'string' && part.startsWith('  ') && before)
      })
      .map((part) => (typeof part === 'string' ? part : part.text))
      .join('')
  })

async function compare(lines: Line[], page: ReactNode | Promise<ReactNode>, only: string[] = []) {
  const strings = await pageStrings(page)
  const rows = printed(lines).map(flat).filter(Boolean)
  const all = rows.join(' ')
  expect(strings.filter((s) => !all.includes(s))).toEqual([])
  // What is left of each line without the page's strings is punctuation.
  const longestFirst = [...strings, ...only].sort((a, b) => b.length - a.length)
  const left = rows.map((row) => longestFirst.reduce((rest, s) => rest.split(s).join(' '), row))
  expect(
    left.filter((rest) => /[^\s·,:[\]]/.test(rest.replace(/^\[(?:image|clip): /, ''))),
  ).toEqual([])
}

const slug = (name: string) => ({ params: Promise.resolve({ slug: name }) })
const PAGES: Record<string, () => ReactNode | Promise<ReactNode>> = {
  '/about': AboutPage,
  '/contact': ContactPage,
  '/dev/null': DevNullPage,
  '/experience': ExperiencePage,
  '/now': NowPage,
  '/stack': StackPage,
}
const pageOf = (path: string, name: string) => {
  if (path.startsWith('/projects/')) return ProjectPage(slug(name))
  if (path.startsWith('/experiments/')) return ExperimentPage(slug(name))
  if (path.startsWith('/extras/')) return ExtraPage(slug(name))
  return PAGES[path]!()
}

describe('cat against the plain page', () => {
  // `cat sky` is worked out, and has its own words (feature 009): terminal-commands.test.ts.
  const places = [...tree.places.values()].filter(({ path }) => path !== '/sky')
  test.each(places.map((place) => [place.path, place] as const))('%s', async (path, place) => {
    // Where it lives is only here; when it was updated is in the page's intro line.
    const only = [place.where, ...(path === '/now' ? [`Updated ${nowUpdatedAt}`] : [])]
    await compare(placeText(place), pageOf(path, place.name), only)
  })

  // Its page is the card (feature 011).
  test('.planet-404', () =>
    compare(placeText(HIDDEN_PLACE), <LostFound titleId="t" />, [PLANET_NAME]))

  test('colophon', () => compare(colophonText(), <ColophonPage />))
})

// SC-004 (feature 007): the comet's card, its page and the terminal are three views of one list.
describe('what Diego is on now, in all three places', () => {
  const noop = () => {}
  const card = () =>
    render(
      <LandCard
        id="/now"
        closing={false}
        coarse={false}
        origin={() => null}
        onTakeOff={noop}
        onNext={noop}
        onPlain={noop}
        onLink={noop}
      />,
    ).container.querySelector('.land-card .card')!
  const items = (root: Element) =>
    [...root.querySelectorAll('.card')].map((item) =>
      [...item.children].map((part) => flat(part.textContent)),
    )

  // An empty list has no place in the terminal: now-empty.test.tsx.
  test.skipIf(nowItems.length === 0)(
    'the same items, each with the same words in the same order, and the same date',
    () => {
      const page = render(<NowPage />).container
      const [onCard, onPage] = [items(card()), items(page)]
      expect(onCard).toEqual(onPage)
      expect(onCard).toHaveLength(nowItems.length)
      const rows = printed(placeText(tree.places.get('/now')!))
        .map(flat)
        .filter(Boolean)
      // Its own heading: title, where, date. Then the items, and nothing else.
      expect(rows.slice(3)).toEqual(onCard.flat())
      for (const text of [page.textContent, card().querySelector('.kicker')!.textContent])
        expect(flat(text)).toMatch(new RegExp(`updated ${escape(nowUpdatedAt)}`, 'i'))
      expect(rows[2]).toBe(`Updated ${nowUpdatedAt}`)
    },
  )
})

describe('with real content: every optional field, or none', () => {
  const project: Project = {
    slug: 'p',
    title: 'Title',
    tagline: 'One line',
    date: '2025-06',
    scope: 'M',
    scopeNote: 'three people',
    role: 'Lead',
    stack: ['Go', 'React'],
    summary: 'A **bold** start.\n\n- first\n- [second](https://example.com/x)',
    highlights: ['Fast', 'Small'],
    instruments: [{ name: 'Camera', description: 'sees far' }],
    links: { live: 'https://live.example.com', repo: '[Repo URL]' },
    media: { src: '/media/a.webm', alt: 'It flies', kind: 'clip' },
  }
  const { media: _, ...still } = project
  const bare = { ...still, instruments: [], links: {}, stack: [] }
  const experiment: Experiment = {
    slug: 'e',
    title: 'T',
    summary: 'S one',
    year: 2024,
    stack: ['C'],
  }
  const extra: Extra = {
    slug: 'x',
    kind: 'talk',
    title: 'T',
    issuer: 'I',
    date: '2024-01',
    summary: 'S two',
  }
  const head = ['T', 'Title', '2025-06', 'Lead', 'three people', '2024', '2024-01', 'I']
  const headed = (lines: Line[]): Line[] => [
    { kind: 'text', tone: 'dim', indent: 0, parts: [head.join(' · ')] },
    ...lines,
  ]
  const kickers = ['Experiment · asteroid', 'Talk · probe']
  const whole = (lines: Line[]) =>
    headed([...lines, { kind: 'text', tone: 'dim', indent: 0, parts: [kickers.join(' ')] }])

  test('a project', async () => {
    const only = [...head, ...kickers]
    await compare(whole(projectText(project)), <ProjectCard project={project} form="full" />, only)
    await compare(whole(projectText(bare)), <ProjectCard project={bare} form="full" />, only)
  })

  test('an experiment and an extra, with and without a link', async () => {
    const only = [...head, ...kickers]
    for (const link of [undefined, 'https://example.com']) {
      const e = link ? { ...experiment, link } : experiment
      const x: Extra = link ? { ...extra, link, signal: true } : extra
      await compare(whole(experimentText(e)), <ExperimentCard experiment={e} form="full" />, only)
      await compare(whole(extraText(x)), <ExtraCard extra={x} form="full" />, only)
    }
  })

  test('a link is followed by its address; a placeholder is only its label', () => {
    const links = projectText(project).flatMap((line) =>
      line.kind === 'text' && line.mark ? [line.parts] : [],
    )
    expect(links).toContainEqual([
      { href: 'https://live.example.com', text: 'Live' },
      '  live.example.com',
    ])
    expect(links).toContainEqual(['Repository'])
  })
})
