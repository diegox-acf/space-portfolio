import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { resetTerminalStore } from '../../src/state/terminal-store.ts'
import { resetFound } from '../../src/state/found-404.ts'
import { Announcer } from '../../src/ui/announcer.tsx'
import { SystemHud } from '../../src/universe/system/hud/hud.tsx'
import { flightRuntime } from '../../src/universe/system/runtime.ts'

// contracts/not-found.md › The scene (FR-020, FR-021, N6 to N10).
const onPlain = vi.fn()
const journey = () => journeyStore().getState()
const box = () => screen.queryByRole('region', { name: '404 · lost in space' })
const home = () => screen.getByRole('button', { name: 'Autopilot home' })
const area = () => screen.getByRole('group', { name: 'Flight' })
const said = () => document.getElementById('announcer')

function hud() {
  render(
    <>
      <Announcer />
      <SystemHud onObservatory={vi.fn()} onSky={vi.fn()} onPlain={onPlain} onPage={vi.fn()} />
    </>,
  )
}
/** Arrived at a wrong address, the print-in over. */
function lost() {
  journey().printLost(true)
  hud()
  act(() => journey().printed())
}

vi.mock('next/navigation', () => ({
  usePathname: () => '/nope',
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}))

beforeEach(() => {
  localStorage.clear()
  resetJourneyStore()
  resetTerminalStore()
  resetFound()
  onPlain.mockReset()
  flightRuntime().label = null
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('the box beside Planet 404', () => {
  test('what happened, and the two ways on', () => {
    lost()
    const inBox = within(box()!)
    expect(inBox.getByText('This address drifted out of the solar system.')).toBeInTheDocument()
    expect(inBox.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Autopilot home',
      'Plain view',
    ])
  })

  test('announced once, and the flight has the focus', async () => {
    lost()
    await vi.waitFor(() =>
      expect(said()).toHaveTextContent(
        '404, lost in space. Autopilot home, or Escape, flies back.',
      ),
    )
    expect(area()).toHaveFocus()
  })

  test('first in the Tab order after the flight’s area', async () => {
    lost()
    await userEvent.tab()
    expect(home()).toHaveFocus()
  })

  test('Autopilot home: the ship flies, the box goes, and the focus is on the flight', async () => {
    lost()
    await userEvent.click(home())
    expect(journey().autopilot.target).toBe('home')
    expect(box()).toBeNull()
    expect(area()).toHaveFocus()
  })

  test('Esc does the same, wherever the focus is', async () => {
    lost()
    await userEvent.keyboard('{Escape}')
    expect(journey().autopilot.target).toBe('home')
  })

  test('a printed label goes first, then an open menu; only then does Esc fly home', async () => {
    lost()
    flightRuntime().label = { id: '/about' } as never
    await userEvent.keyboard('{Escape}')
    expect(journey().autopilot.target).toBeNull()
    flightRuntime().label = null
    act(() => journey().toggleAutopilot(true))
    await userEvent.keyboard('{Escape}')
    expect(journey().autopilot).toEqual({ open: false, target: null })
    await userEvent.keyboard('{Escape}')
    expect(journey().autopilot.target).toBe('home')
  })

  test('Plain view is the bar’s plain view', async () => {
    lost()
    await userEvent.click(within(box()!).getByRole('button', { name: 'Plain view' }))
    expect(onPlain).toHaveBeenCalledOnce()
  })

  test('steering away on the way home: back outside the edge, gone inside it (N7, N8)', () => {
    lost()
    act(() => journey().flyHome())
    act(() => journey().takeControl())
    expect(box()).not.toBeNull()
    act(() => journey().inside())
    expect(box()).toBeNull()
  })

  test('nothing else speaks over it: no help for the first flight', () => {
    lost()
    expect(document.querySelector('.flight-hint')).toBeNull()
    expect(journey().autopilot.open).toBe(false)
  })

  test('no box for who flew out through the edge', () => {
    act(() => {
      journey().printIn(null)
    })
    hud()
    act(() => {
      journey().printed()
      journey().passed()
    })
    expect(box()).toBeNull()
  })
})
