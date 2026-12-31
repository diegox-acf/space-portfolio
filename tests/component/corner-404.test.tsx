import { act, cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { SiteHeader } from '../../src/plain/site-header.tsx'
import { find, resetFound } from '../../src/state/found-404.ts'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { resetTerminalStore } from '../../src/state/terminal-store.ts'
import { SkyHud } from '../../src/universe/sky/hud.tsx'
import { SystemHud } from '../../src/universe/system/hud/hud.tsx'

// Once Planet 404 is found (feature 011, FR-011, FR-013): its patch in the corner, its name on the
// autopilot's list; before that, no trace of it.
vi.mock('next/navigation', () => ({
  usePathname: () => '/system',
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}))

const journey = () => journeyStore().getState()
const corner = () => document.querySelector('.flight-home')!
const onIt = () => corner().querySelector('[data-patch="404"]') !== null
const nothing = vi.fn()
const flight = () =>
  render(<SystemHud onObservatory={nothing} onSky={nothing} onPlain={nothing} onPage={nothing} />)

beforeEach(() => {
  localStorage.clear()
  resetFound()
  resetJourneyStore()
  resetTerminalStore()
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
  localStorage.clear()
})

describe('the corner', () => {
  test('in flight the picture changes, not the button', () => {
    journey().launch({ crossfade: true })
    journey().swapped()
    journey().revealed()
    flight()
    const name = /^Diegox\s*Observatory$/
    expect(screen.getByRole('button', { name })).toBe(corner())
    expect(onIt()).toBe(false)
    act(() => void find())
    expect(onIt()).toBe(true)
    expect(corner().querySelectorAll('svg')).toHaveLength(1)
    expect(screen.getByRole('button', { name })).toBe(corner())
  })

  test('in tonight’s sky too', () => {
    render(<SkyHud onBack={nothing} onPlain={nothing} />)
    expect(onIt()).toBe(false)
    act(() => void find())
    expect(onIt()).toBe(true)
  })

  test('a plain page keeps the mission patch', () => {
    find()
    const { container } = render(<SiteHeader places={[]} />)
    expect(container.querySelector('svg')).not.toBeNull()
    expect(container.querySelector('[data-patch="404"]')).toBeNull()
  })
})

describe('the autopilot’s list', () => {
  test('last, under "Off the map", once found; before that the page doesn’t name it', () => {
    journey().launch({ crossfade: true })
    journey().swapped()
    journey().revealed()
    flight()
    expect(document.body.innerHTML).not.toMatch(/planet[- ]404|off the map/i)
    act(() => void find())
    act(() => journey().toggleAutopilot(true))
    const menu = screen.getByRole('menu', { name: 'Autopilot' })
    const group = within(menu).getByRole('group', { name: 'Off the map' })
    const entry = within(group).getByRole('menuitem', { name: 'Planet 404' })
    expect(within(menu).getAllByRole('menuitem').at(-1)).toBe(entry)
    act(() => entry.click())
    expect(journey().autopilot.target).toBe('.planet-404')
  })
})
