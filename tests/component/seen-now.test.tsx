import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import NowPage from '../../app/now/page.tsx'
import ProjectPage from '../../app/projects/[slug]/page.tsx'
import { nowItems, nowSlugs, projects, shippedFrom } from '../../content/index.ts'
import { HomeSections } from '../../src/plain/home/sections.tsx'
import { nowRead } from '../../src/lib/now-read.ts'
import { NOW_KEY, readSeen, resetSeenMemory } from '../../src/state/seen-now.ts'
import { CardContents } from '../../src/universe/system/card/contents.tsx'

// Feature 007, FR-024: what counts as seen, and as told. The terminal: terminal-console.test.tsx.
vi.mock('../../content/now.ts', () => import('../fixtures/now-shipped.ts'))
const visible = nowItems.map((item) => item.slug)
const shipped = nowSlugs.filter((slug) => !visible.includes(slug))
const mission = projects.find((project) => shippedFrom(project.slug).length > 0)!
const other = projects.find((project) => shippedFrom(project.slug).length === 0)!
const page = (slug: string) => ProjectPage({ params: Promise.resolve({ slug }) })

beforeEach(() => {
  localStorage.clear()
  resetSeenMemory()
})
afterEach(() => cleanup())

test('the card and the page of /now count as seen; the names on the home page don’t', () => {
  render(<HomeSections />)
  expect(localStorage.getItem(NOW_KEY)).toBeNull()
  render(<CardContents id="/now" />)
  expect(readSeen()).toEqual(visible)
  localStorage.clear()
  render(<NowPage />)
  expect(readSeen()).toEqual(visible)
})

test('the mission’s card and page count as being told; another project’s don’t', async () => {
  for (const show of [
    async (slug: string) => <CardContents id={`/projects/${slug}`} />,
    async (slug: string) => await page(slug),
  ]) {
    localStorage.setItem(NOW_KEY, JSON.stringify([...visible, ...shipped]))
    render(await show(other.slug))
    expect(readSeen()).toEqual([...visible, ...shipped])
    render(await show(mission.slug))
    expect(readSeen()).toEqual(visible)
  }
})

test('every other place means nothing here', () => {
  for (const path of ['/about', '/dev/null', `/projects/${other.slug}`, '/projects/none', '/'])
    expect(nowRead(path), path).toBeNull()
})
