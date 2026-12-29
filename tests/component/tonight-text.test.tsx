import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { TonightSummary } from '../../src/plain/sky/tonight-summary.tsx'
import { TonightText } from '../../src/plain/sky/tonight-text.tsx'
import { placeOfZone } from '../../src/sky/place.ts'
import { tonightAt, type Tonight } from '../../src/sky/tonight.ts'

// contracts/tonight.md › The plain page (FR-027).
const madrid = placeOfZone('Europe/Madrid')
const night = Date.parse('2027-01-20T21:00:00Z')
const tonight = tonightAt(madrid, night)
vi.mock('../../src/plain/after-first-paint.ts', () => ({
  afterFirstPaint: (run: () => void) => {
    run()
    return () => {}
  },
}))
afterEach(() => cleanup())

describe('what is up tonight', () => {
  const seen = (change: Partial<Tonight>) =>
    render(<TonightText tonight={{ ...tonight, ...change }} />)

  test('the Moon, where to look for each planet, and the constellations', () => {
    seen({
      moon: { phase: 'waxing gibbous', lit: 58, up: true, az: 225, alt: 60 },
      planets: [{ name: 'Jupiter', az: 135, alt: 60 }],
      figures: ['Orion', 'Taurus'],
    })
    expect(screen.getByText('waxing gibbous, 58 % lit, high in the south-west')).toBeVisible()
    expect(screen.getByText('Jupiter: high in the south-east')).toBeVisible()
    expect(screen.getByText('Orion, Taurus')).toBeVisible()
  })

  test('nothing of it up', () => {
    seen({ moon: { phase: 'new moon', lit: 0, up: false, az: 0, alt: -40 }, planets: [] })
    expect(screen.getByText(/below the horizon/)).toBeVisible()
    expect(screen.getByText('No planet is up')).toBeVisible()
  })
})

describe('the summary on the page', () => {
  test('the HTML says what the page works out, and that it needs scripting', () => {
    const html = renderToString(<TonightSummary />)
    expect(html).toContain('This page works out tonight’s sky for your city')
    expect(html).toContain('<noscript>It needs scripting for that.</noscript>')
  })

  test('then the answer takes its place, with the time it is for', async () => {
    render(<TonightSummary load={() => Promise.resolve(tonight)} />)
    await waitFor(() => expect(screen.getByText(/^Tonight’s sky from Madrid\./)).toBeVisible())
    expect(screen.getByText(/This is the sky at \d\d:\d\d\./)).toBeVisible()
    expect(screen.queryByText(/This page works out/)).toBeNull()
  })

  test('by day it says that it shows tonight', async () => {
    const day = tonightAt(madrid, Date.parse('2027-01-20T12:00:00Z'))
    render(<TonightSummary load={() => Promise.resolve(day)} />)
    await waitFor(() =>
      expect(screen.getByText(/The sun is up; showing tonight at 22:00\./)).toBeVisible(),
    )
  })

  test('without its file it says so, and stays', async () => {
    render(<TonightSummary load={() => Promise.reject(new Error('gone'))} />)
    await waitFor(() =>
      expect(screen.getByText('Tonight’s sky can’t be worked out right now.')).toBeVisible(),
    )
  })
})
