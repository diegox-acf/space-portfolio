import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { chooseCursor, cursorOn, resetCursorChoice } from '../../src/plain/cursor-preference.ts'
import { SiteFooter } from '../../src/plain/site-footer.tsx'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { resetSound, soundGone, soundMuted, soundStarts } from '../../src/state/sound.ts'
import { resetTerminalStore, terminalStore } from '../../src/state/terminal-store.ts'
import { HeroCorner } from '../../src/universe/overlay/hero-corner.tsx'
import { SystemHud } from '../../src/universe/system/hud/hud.tsx'
import { flightRuntime } from '../../src/universe/system/runtime.ts'

// Feature 013, contracts/menu.md: ME1 to ME15, on the landing page and in flight. The sky's own entries
// are in sky-hud.test.tsx; what only a browser knows (places, sizes, a press beside it over a planet) in
// tests/e2e/menu.spec.ts.
vi.mock('next/navigation', () => ({
  usePathname: () => '/system',
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}))
const switchToPlain = vi.hoisted(() => vi.fn(() => Promise.resolve()))
vi.mock('../../src/plain/switch-view.ts', async (original) => ({
  ...(await original<object>()),
  switchToPlain,
}))

let fine: boolean
const journey = () => journeyStore().getState()
const go = (step: () => void) => act(step)
const button = () => screen.getByRole('button', { name: 'Menu' })
const panel = () => screen.queryByRole('region', { name: 'Menu' })
const inside = () => within(panel()!)
const shade = () => document.querySelector('.menu-shade')!
const area = () => document.getElementById('flight-area')!
const title = () => document.getElementById('land-title')!
const entries = () =>
  [...panel()!.querySelectorAll('.menu-entries :is(button, a, label)')].map((element) =>
    (element.getAttribute('aria-label') ?? element.textContent).replace(/\.? ?Change view$/, ''),
  )
const [onPlain, onSky] = [vi.fn(), vi.fn()]
const showFlight = () =>
  render(<SystemHud onObservatory={vi.fn()} onSky={onSky} onPlain={onPlain} onPage={vi.fn()} />)
const landed = () => {
  go(() => journey().land('/about'))
  go(() => journey().touchDown())
}

beforeEach(() => {
  fine = true
  localStorage.clear()
  localStorage.setItem('sp:hints', JSON.stringify(['flight']))
  vi.stubGlobal('AudioContext', class {})
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  resetSound()
  soundStarts()
  resetCursorChoice()
  resetJourneyStore()
  resetTerminalStore()
  onPlain.mockReset()
  switchToPlain.mockClear()
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('coarse') ? !fine : query.includes('reduced') ? false : fine,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
})
afterEach(() => {
  cleanup()
  document.documentElement.removeAttribute('data-motion')
  vi.unstubAllGlobals()
})

describe('on the landing page', () => {
  test('a button named "Menu", last in the corner, that says whether it is open (ME1, ME4)', async () => {
    render(<HeroCorner />)
    expect(button()).toHaveAttribute('aria-expanded', 'false')
    expect(button()).not.toHaveAttribute('aria-controls')
    expect(button().previousElementSibling).toBe(screen.getByRole('button', { name: 'Mute' }))
    expect(panel()).toBeNull()
    await userEvent.click(button())
    expect(button()).toHaveAttribute('aria-expanded', 'true')
    expect(button()).toHaveAttribute('aria-controls', panel()!.id)
    expect(inside().getByRole('heading', { name: 'Menu' })).toBeInTheDocument()
  })

  test('its entries, in the order of FR-003', async () => {
    render(<HeroCorner />)
    await userEvent.click(button())
    expect(entries()).toEqual([
      'Terminal',
      'Plain view',
      'Contact',
      'Always reduce motion',
      'Ship cursor',
      'Map',
      'Colophon',
    ])
    for (const [name, href] of [
      ['Contact', '/contact'],
      ['Map', '/system'],
      ['Colophon', '/colophon'],
    ] as const)
      expect(inside().getByRole('link', { name })).toHaveAttribute('href', href)
  })

  test('without a mouse there is no ship cursor to switch', async () => {
    fine = false
    render(<HeroCorner />)
    await userEvent.click(button())
    expect(entries()).not.toContain('Ship cursor')
  })

  test('Terminal: the menu closes, and the terminal opens from its button (ME8)', async () => {
    render(<HeroCorner />)
    await userEvent.click(button())
    let focused: Element | null = null
    const stop = terminalStore().subscribe(() => (focused ??= document.activeElement))
    await userEvent.click(inside().getByRole('button', { name: 'Terminal' }))
    stop()
    expect(terminalStore().getState().phase).toBe('loading')
    // The terminal gives the focus back to what had it when it was asked for.
    expect(focused).toBe(button())
    expect(panel()).toBeNull()
    expect(button()).toHaveAttribute('aria-busy', 'true')
  })

  test('Plain view: the menu closes, then the view changes', async () => {
    render(<HeroCorner />)
    await userEvent.click(button())
    await userEvent.click(inside().getByRole('button', { name: 'Plain view' }))
    expect(switchToPlain).toHaveBeenCalledOnce()
    expect(panel()).toBeNull()
  })

  test('a launch closes it, and the turn to the sky takes it away', async () => {
    const { rerender } = render(<HeroCorner />)
    await userEvent.click(button())
    go(() => journey().launch({ crossfade: true }))
    expect(panel()).toBeNull()
    rerender(<HeroCorner hidden />)
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull()
  })

  test('without sound the menu is alone in the corner', () => {
    render(<HeroCorner />)
    act(() => soundGone())
    expect(screen.queryByRole('button', { name: 'Mute' })).toBeNull()
    expect(button().previousElementSibling).toBeNull()
  })
})

describe('opening and closing (ME6 to ME12)', () => {
  beforeEach(() => {
    journey().launch({ crossfade: true })
    journey().swapped()
    journey().revealed()
    journey().toggleAutopilot(false)
    showFlight()
  })

  test('the entries of the flight', async () => {
    await userEvent.click(button())
    expect(entries()).toEqual([
      'Camera: high chase',
      'Terminal',
      'Plain view',
      'Always reduce motion',
      'Ship cursor',
    ])
  })

  test('the focus goes to the first entry; Tab past the last one leaves it open', async () => {
    const user = userEvent.setup()
    button().focus()
    await user.keyboard('{Enter}')
    expect(inside().getByRole('button', { name: /^Camera/ })).toHaveFocus()
    act(() => inside().getByRole('switch', { name: 'Ship cursor' }).focus())
    await user.tab()
    expect(panel()).toContainElement(inside().getByRole('switch', { name: 'Ship cursor' }))
    expect(panel()!.contains(document.activeElement)).toBe(false)
  })

  test.each<[string, (user: ReturnType<typeof userEvent.setup>) => Promise<void>]>([
    ['Esc', (user) => user.keyboard('{Escape}')],
    [
      'its close button',
      (user) => user.click(inside().getByRole('button', { name: 'Close menu' })),
    ],
    ['the menu button', (user) => user.click(button())],
    ['a press beside it', (user) => user.click(shade())],
  ])('%s closes it, and the focus is on the menu button', async (_, close) => {
    const user = userEvent.setup()
    await user.click(button())
    await close(user)
    expect(panel()).toBeNull()
    expect(button()).toHaveFocus()
    expect(journey().phase).toBe('flying')
  })

  test('Camera, pressed again and again, leaves it open and tells the view', async () => {
    await userEvent.click(button())
    await userEvent.click(inside().getByRole('button', { name: 'Camera: high chase. Change view' }))
    expect(journey().camera).toBe('top')
    const camera = inside().getByRole('button', { name: 'Camera: top-down. Change view' })
    expect(camera).toHaveTextContent(/top-down/i)
    expect(camera).toHaveAttribute('aria-keyshortcuts', 'C')
    await userEvent.click(camera)
    expect(journey().camera).toBe('chase')
  })

  test('Plain view closes it first', async () => {
    onPlain.mockImplementation(() => expect(button()).toHaveFocus())
    await userEvent.click(button())
    await userEvent.click(inside().getByRole('button', { name: 'Plain view' }))
    expect(onPlain).toHaveBeenCalledOnce()
    expect(panel()).toBeNull()
  })

  test('its switches are the footer’s: a change in one place shows in the other', async () => {
    const footer = within(render(<SiteFooter />).container)
    await userEvent.click(button())
    await userEvent.click(inside().getByRole('switch', { name: 'Ship cursor' }))
    expect(cursorOn()).toBe(false)
    expect(footer.getByRole('switch', { name: 'Ship cursor' })).not.toBeChecked()
    act(() => chooseCursor(true))
    expect(inside().getByRole('switch', { name: 'Ship cursor' })).toBeChecked()
    await userEvent.click(inside().getByRole('switch', { name: 'Always reduce motion' }))
    expect(footer.getByRole('switch', { name: 'Always reduce motion' })).toBeChecked()
    await userEvent.click(inside().getByRole('switch', { name: 'Always reduce motion' }))
    expect(panel()).not.toBeNull()
  })

  test('only one panel at a time, and the focus goes with the one that opens (ME12)', async () => {
    const autopilot = screen.getByRole('button', { name: 'Autopilot' })
    await userEvent.click(autopilot)
    await userEvent.click(button())
    expect(journey().autopilot.open).toBe(false)
    expect(panel()!.contains(document.activeElement)).toBe(true)
    await userEvent.click(autopilot)
    expect(panel()).toBeNull()
    expect(journey().autopilot.open).toBe(true)
    expect(document.activeElement).toHaveAttribute('role', 'menuitem')
  })

  test.each<[string, () => void]>([
    ['choosing a destination', () => journey().fly('/about')],
    ['a landing', () => journey().land('/about')],
    ['leaving space', () => journey().returnToHero()],
    ['another page', () => journey().park()],
    ['the terminal', () => terminalStore().setState({ phase: 'open', paused: true })],
  ])('%s closes it', async (_, step) => {
    await userEvent.click(button())
    go(step)
    expect(panel()).toBeNull()
  })

  test('a landing takes the focus out of it, to the sky', async () => {
    await userEvent.click(button())
    go(() => journey().land('/about'))
    expect(button()).toBeDisabled()
    expect(area()).toHaveFocus()
  })

  test('the autopilot goes on behind it, and may let go', async () => {
    go(() => journey().fly('/about'))
    await userEvent.click(button())
    expect(journey().autopilot.target).toBe('/about')
    go(() => journey().takeControl())
    expect(panel()).not.toBeNull()
  })

  test('opening it lets go of every control; flight keys do nothing in it (ME11)', async () => {
    const user = userEvent.setup()
    area().focus()
    fireEvent.keyDown(area(), { key: 'w', code: 'KeyW' })
    flightRuntime().controls.steer = { x: 10, y: 10 }
    expect(flightRuntime().controls.keys.thrust).toBe(1)
    await user.click(button())
    expect(flightRuntime().controls.keys.thrust).toBe(0)
    expect(flightRuntime().controls.steer).toBeNull()
    const { camera } = journey()
    await user.keyboard('fc')
    expect(journey().camera).toBe(camera)
    expect(journey().autopilot.open).toBe(false)
    expect(panel()).not.toBeNull()
    // Nor on the sky, where Shift+Tab leads past the button.
    fireEvent.keyDown(area(), { key: 'w', code: 'KeyW' })
    expect(flightRuntime().controls.keys.thrust).toBe(0)
    await user.click(button())
    fireEvent.keyDown(area(), { key: 'w', code: 'KeyW' })
    expect(flightRuntime().controls.keys.thrust).toBe(1)
  })

  test('the speaker stays beside it and works while it is open', async () => {
    await userEvent.click(button())
    await userEvent.click(screen.getByRole('button', { name: 'Mute' }))
    expect(soundMuted()).toBe(true)
    expect(panel()).not.toBeNull()
  })
})

describe('with a card open (ME13 to ME15, D-180)', () => {
  beforeEach(() => {
    journey().launch({ crossfade: true })
    journey().swapped()
    journey().revealed()
    journey().toggleAutopilot(false)
    showFlight()
    landed()
  })
  const plainLink = () => screen.getByRole('link', { name: 'Plain view' })

  test('Tab goes from the card to the menu button and back', async () => {
    const user = userEvent.setup()
    expect(title()).toHaveFocus()
    plainLink().focus()
    await user.tab()
    expect(button()).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)
    button().focus()
    await user.tab({ shift: true })
    expect(plainLink()).toHaveFocus()
    title().focus()
    await user.tab({ shift: true })
    expect(button()).toHaveFocus()
  })

  test('and through the open menu, both ways; Camera waits', async () => {
    const user = userEvent.setup()
    button().focus()
    await user.keyboard('{Enter}')
    expect(inside().getByRole('button', { name: /^Camera/ })).toBeDisabled()
    expect(inside().getByRole('button', { name: 'Terminal' })).toHaveFocus()
    const last = inside().getByRole('switch', { name: 'Ship cursor' })
    last.focus()
    await user.tab()
    const first = document.activeElement!
    expect(screen.getByRole('dialog').contains(first)).toBe(true)
    await user.tab({ shift: true })
    expect(last).toHaveFocus()
  })

  test('while it closes the menu’s button is off, and Tab stays in it', async () => {
    plainLink().focus()
    go(() => journey().takeOff())
    expect(button()).toBeDisabled()
    await userEvent.tab()
    expect(document.activeElement).not.toBe(plainLink())
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)
  })

  test('nothing else of the bar can be reached', () => {
    for (const element of [
      area(),
      document.querySelector('.flight-home')!,
      document.querySelector('.mute-button')!,
    ]) {
      expect(element).toHaveAttribute('tabindex', '-1')
      expect(element.closest('[aria-hidden="true"]')).not.toBeNull()
    }
    expect(document.getElementById('flight-help')).toHaveAttribute('aria-hidden', 'true')
    expect(document.querySelector('.flight-autopilot')).toBeDisabled()
  })

  test('Esc closes the menu first, and the focus is in the card; the next one takes off', async () => {
    const user = userEvent.setup()
    await user.click(button())
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    // Held a little too long.
    fireEvent.keyDown(document.activeElement!, { key: 'Escape', repeat: true })
    expect(panel()).toBeNull()
    expect(journey().phase).toBe('landed')
    expect(title()).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(journey().phase).toBe('takingOff')
  })
})
