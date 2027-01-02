import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import NotFound from '../../app/not-found.tsx'
import LostRoute from '../../app/lost/page.tsx'
import { LostPage } from '../../src/ui/lost-page.tsx'

// contracts/not-found.md › The page (FR-018, FR-019; N1).
afterEach(() => cleanup())

describe('the 404 page', () => {
  test('the words, and links to the home page and the map', () => {
    render(<LostPage />)
    const main = within(screen.getByRole('main'))
    expect(main.getByRole('heading', { level: 1 })).toHaveTextContent('404 · lost in space')
    expect(main.getByText('This address drifted out of the solar system.')).toBeInTheDocument()
    expect(main.getByRole('link', { name: 'Back to the home page' })).toHaveAttribute('href', '/')
    expect(main.getByRole('link', { name: 'The map of every page' })).toHaveAttribute(
      'href',
      '/system',
    )
  })

  test('the planet is drawn in the page, and only for the eyes', () => {
    render(<LostRoute />)
    const drawing = screen.getByRole('main').querySelector('svg')
    expect(drawing).toHaveAttribute('aria-hidden', 'true')
    expect(drawing!.querySelectorAll('path').length).toBeGreaterThan(10)
  })

  test('its frame carries the mark the gate looks for, and the skip link’s target', () => {
    render(<LostPage />)
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('data-lost')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  // Next.js copies app/not-found.tsx into every page, so the drawing would weigh on all of them (FR-025).
  test('the one Next.js shows in development is the same page without the drawing', () => {
    const html = (page: React.ReactElement) => {
      const { container, unmount } = render(page)
      container.querySelector('svg.lost-planet')?.remove()
      const text = container.innerHTML.replace(/_r_\w+_/g, '')
      unmount()
      return text
    }
    expect(html(<NotFound />)).toBe(html(<LostRoute />))
    render(<NotFound />)
    expect(screen.getByRole('main').querySelector('.lost-planet')).toBeNull()
  })
})
