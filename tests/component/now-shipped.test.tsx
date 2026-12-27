import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import NowPage from '../../app/now/page.tsx'
import ProjectPage from '../../app/projects/[slug]/page.tsx'
import {
  experiments,
  extras,
  nowItems,
  projects,
  roles,
  shippedFrom,
  stack,
} from '../../content/index.ts'
import { HomeSections } from '../../src/plain/home/sections.tsx'
import { lineText } from '../../src/terminal/lines.ts'
import { placeText } from '../../src/terminal/place-text.ts'
import { buildTree } from '../../src/terminal/tree.ts'
import { CardContents } from '../../src/universe/system/card/contents.tsx'

// SC-005 (feature 007): `graduatedTo` is the only edit, and everything follows from it.
vi.mock('../../content/now.ts', () => import('../fixtures/now-shipped.ts'))
afterEach(() => cleanup())

const tree = buildTree({ projects, experiments, extras, roles, stack, nowItems })
const flat = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim()
const rows = (path: string) => placeText(tree.places.get(path)!).map((line) => flat(lineText(line)))
const card = (path: string) => flat(render(<CardContents id={path} />).container.textContent)
const mission = projects.find((project) => shippedFrom(project.slug).length > 0)!
const [item] = shippedFrom(mission.slug)

describe('something that shipped', () => {
  test('it is under Now nowhere', () => {
    const home = flat(render(<HomeSections />).container.textContent)
    const page = flat(render(<NowPage />).container.textContent)
    for (const place of [card('/now'), page, home, rows('/now').join(' ')]) {
      expect(place).not.toContain(item!.title)
      for (const { title } of nowItems) expect(place).toContain(title)
    }
  })

  test('its project says where it came from, in all three places; no other project does', async () => {
    const line = `From /now ${item!.started}`
    for (const { slug } of projects) {
      const path = `/projects/${slug}`
      const page = render(<>{await ProjectPage({ params: Promise.resolve({ slug }) })}</>)
      for (const place of [card(path), flat(page.container.textContent), rows(path).join(' ')])
        if (slug === mission.slug) expect(place).toContain(line)
        else expect(place).not.toContain('From /now')
    }
    // Under the terminal's heading (title, where, meta), before the project itself.
    expect(rows(`/projects/${mission.slug}`)[3]).toBe(line)
  })
})
