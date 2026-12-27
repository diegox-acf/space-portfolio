import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import * as content from '../../content/index.ts'
import NowPage from '../../app/now/page.tsx'
import { HomeSections } from '../../src/plain/home/sections.tsx'
import { buildTree } from '../../src/terminal/tree.ts'
import { LandCard } from '../../src/universe/system/card/land-card.tsx'

// FR-013 (feature 007): what every place says when nothing is in progress.
vi.mock('../../content/now.ts', () => ({ now: { updatedAt: '2026-12-17', items: [] } }))
afterEach(() => cleanup())

const NOTHING = /nothing here yet/i

test('the comet’s card and the plain page say so, and keep the date', () => {
  const { container } = render(
    <LandCard
      id="/now"
      closing={false}
      coarse={false}
      origin={() => null}
      onTakeOff={vi.fn()}
      onNext={vi.fn()}
      onPlain={vi.fn()}
      onLink={vi.fn()}
    />,
  )
  expect(screen.getByText(NOTHING)).toBeInTheDocument()
  expect(container.querySelector('.kicker')).toHaveTextContent('Comet · now · updated 2026-12-17')
  // A real date is marked up as one, and is heard with the title, which takes the focus after it.
  expect(container.querySelector('.kicker time')).toHaveAttribute('datetime', '2026-12-17')
  expect(screen.getByRole('heading', { level: 2 })).toHaveAccessibleDescription(
    'Comet · now · updated 2026-12-17',
  )
  expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
  cleanup()
  render(<NowPage />)
  expect(screen.getByText(NOTHING)).toBeInTheDocument()
  expect(screen.getByText('2026-12-17')).toBeInTheDocument()
})

test('the home page and the terminal leave Now out', () => {
  render(<HomeSections content={content} />)
  expect(screen.queryByRole('heading', { name: 'Now' })).toBeNull()
  expect(buildTree(content).places.has('/now')).toBe(false)
})
