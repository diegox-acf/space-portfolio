import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { chooseCursor, cursorOn, resetCursorChoice } from '../../src/plain/cursor-preference.ts'
import { SiteFooter } from '../../src/plain/site-footer.tsx'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { choose, resetSound, soundStarts, soundGone, soundMuted } from '../../src/state/sound.ts'
import { resetTerminalStore, terminalStore } from '../../src/state/terminal-store.ts'
import { SystemHud } from '../../src/universe/system/hud/hud.tsx'

// Feature 008, contracts/launch.md › Settings (FR-010).
vi.mock('next/navigation', () => ({
  usePathname: () => '/system',
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}))

let fine: boolean
const journey = () => journeyStore().getState()
const go = (step: () => void) => act(step)
const button = () => screen.getByRole('button', { name: 'Settings' })
const autopilot = () => screen.getByRole('button', { name: 'Autopilot' })
const panel = () => screen.queryByRole('region', { name: 'Settings' })
const area = () => document.getElementById('flight-area')!
const onSky = vi.fn()
const show = () =>
  render(<SystemHud onObservatory={vi.fn()} onSky={onSky} onPlain={vi.fn()} onPage={vi.fn()} />)

beforeEach(() => {
  fine = true
  localStorage.clear()
  localStorage.setItem('sp:hints', JSON.stringify(['flight']))
  resetCursorChoice()
  resetJourneyStore()
  resetTerminalStore()
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('coarse') ? !fine : query.includes('reduced') ? false : fine,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  journey().launch({ crossfade: true })
  journey().swapped()
  journey().revealed()
  journey().toggleAutopilot(false)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Settings in the flight bar', () => {
  test('stands after "plain view", closed, and only where there is a mouse', () => {
    const { unmount } = show()
    expect(button()).toHaveAttribute('aria-expanded', 'false')
    // It isn't there to be named yet.
    expect(button()).not.toHaveAttribute('aria-controls')
    expect(button().previousElementSibling).toHaveTextContent('plain view')
    expect(panel()).toBeNull()
    unmount()
    fine = false
    show()
    expect(screen.queryByRole('button', { name: 'Settings' })).toBeNull()
    expect(document.getElementById('flight-settings')).toBeNull()
  })

  test('opens with the focus on its first switch, and Esc gives it back to the sky', async () => {
    show()
    const user = userEvent.setup()
    button().focus()
    await user.keyboard('{Enter}')
    expect(button()).toHaveAttribute('aria-expanded', 'true')
    expect(button()).toHaveAttribute('aria-controls', 'flight-settings')
    const switches = within(panel()!).getAllByRole('switch')
    expect(switches[0]).toHaveAccessibleName('Ship cursor')
    expect(switches[1]).toHaveAccessibleName('Always reduce motion')
    expect(switches[0]).toHaveFocus()
    await user.tab()
    expect(switches[1]).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(panel()).toBeNull()
    expect(area()).toHaveFocus()
    expect(journey().phase).toBe('flying')
  })

  test('its switches are the footer’s: a change in one place shows in the other', async () => {
    const footer = render(<SiteFooter />)
    show()
    const user = userEvent.setup()
    await user.click(button())
    const inFooter = within(footer.container)
    await user.click(within(panel()!).getByRole('switch', { name: 'Ship cursor' }))
    expect(cursorOn()).toBe(false)
    expect(inFooter.getByRole('switch', { name: 'Ship cursor' })).not.toBeChecked()
    act(() => chooseCursor(true))
    expect(within(panel()!).getByRole('switch', { name: 'Ship cursor' })).toBeChecked()
    await user.click(within(panel()!).getByRole('switch', { name: 'Always reduce motion' }))
    expect(inFooter.getByRole('switch', { name: 'Always reduce motion' })).toBeChecked()
    await user.click(within(panel()!).getByRole('switch', { name: 'Always reduce motion' }))
  })

  test('one panel at a time, and the focus goes with the one that opens', async () => {
    show()
    const user = userEvent.setup()
    await user.click(autopilot())
    await user.click(button())
    expect(journey().autopilot.open).toBe(false)
    expect(panel()).not.toBeNull()
    expect(within(panel()!).getAllByRole('switch')[0]).toHaveFocus()
    await user.click(autopilot())
    expect(panel()).toBeNull()
    expect(journey().autopilot.open).toBe(true)
    expect(document.activeElement).toHaveAttribute('role', 'menuitem')
  })

  test('its button closes it too; a press on the sky leaves it open', async () => {
    show()
    const user = userEvent.setup()
    await user.click(button())
    fireEvent.pointerDown(area())
    expect(panel()).not.toBeNull()
    expect(area()).toHaveFocus()
    await user.click(button())
    expect(panel()).toBeNull()
    expect(area()).toHaveFocus()
  })

  test('Esc on the sky closes it as well', async () => {
    show()
    const user = userEvent.setup()
    await user.click(button())
    area().focus()
    await user.keyboard('{Escape}')
    expect(panel()).toBeNull()
  })

  test.each<[string, () => void]>([
    ['choosing a destination', () => journey().fly('/about')],
    ['a landing', () => journey().land('/about')],
    ['leaving space', () => journey().returnToHero()],
    ['another page', () => journey().park()],
    ['the terminal', () => terminalStore().setState({ phase: 'open', paused: true })],
  ])('%s closes it', async (_, step) => {
    show()
    await userEvent.click(button())
    expect(panel()).not.toBeNull()
    go(step)
    expect(panel()).toBeNull()
  })

  test('it opens during an autopilot flight, which goes on behind it', async () => {
    journey().fly('/about')
    show()
    await userEvent.click(button())
    expect(panel()).not.toBeNull()
    expect(journey().autopilot.target).toBe('/about')
  })

  test('the autopilot letting go leaves it open', async () => {
    journey().fly('/about')
    show()
    await userEvent.click(button())
    go(() => journey().takeControl())
    expect(journey().autopilot.target).toBeNull()
    expect(panel()).not.toBeNull()
  })

  test('a landing takes the focus out of it, to the sky', async () => {
    show()
    await userEvent.click(button())
    expect(within(panel()!).getAllByRole('switch')[0]).toHaveFocus()
    go(() => journey().land('/about'))
    expect(area()).toHaveFocus()
  })

  test('Esc held a little too long closes it without taking off', async () => {
    show()
    go(() => journey().land('/about'))
    go(() => journey().touchDown())
    await userEvent.click(button())
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    fireEvent.keyDown(document.activeElement!, { key: 'Escape', repeat: true })
    expect(panel()).toBeNull()
    expect(journey().phase).toBe('landed')
  })

  test('with a card open: the focus stays in the card, and Esc closes the panel first', async () => {
    show()
    go(() => journey().land('/about'))
    expect(button()).toBeDisabled()
    go(() => journey().touchDown())
    const title = document.getElementById('land-title')!
    expect(title).toHaveFocus()
    expect(button()).toHaveAttribute('tabindex', '-1')
    const user = userEvent.setup()
    await user.click(button())
    const cursor = within(panel()!).getByRole('switch', { name: 'Ship cursor' })
    expect(title).toHaveFocus()
    expect(cursor).toHaveAttribute('tabindex', '-1')
    await user.click(cursor)
    expect(cursorOn()).toBe(false)
    expect(title).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(panel()).toBeNull()
    expect(journey().phase).toBe('landed')
    expect(title).toHaveFocus()
    await user.click(button())
    await user.keyboard('{Escape}{Escape}')
    expect(journey().phase).toBe('takingOff')
  })

  test('the flight keys do nothing in it', async () => {
    show()
    const user = userEvent.setup()
    await user.click(button())
    const { camera } = journey()
    await user.keyboard('fc')
    expect(journey().camera).toBe(camera)
    expect(journey().autopilot.open).toBe(false)
    expect(panel()).not.toBeNull()
  })
})

test("the autopilot's last entry leads to tonight's sky, not to a place (feature 009, K11)", async () => {
  show()
  await userEvent.click(autopilot())
  const last = screen.getAllByRole('menuitem').at(-1)!
  expect(last).toHaveTextContent('Tonight’s sky')
  await userEvent.click(last)
  expect(onSky).toHaveBeenCalledOnce()
  expect(journey().autopilot).toEqual({ open: false, target: null })
  expect(area()).toHaveFocus()
})

describe('the sound in the flight (feature 010, contracts/controls.md)', () => {
  beforeEach(() => {
    vi.stubGlobal('AudioContext', class {})
    resetSound()
    // The first press has come.
    soundStarts()
  })
  const mute = () => screen.getByRole('button', { name: 'Mute' })

  test('the mute button stands between "plain view" and Settings', () => {
    show()
    expect(mute().previousElementSibling).toHaveTextContent('plain view')
    expect(mute().nextElementSibling).toBe(button())
  })

  test('Settings has the switch as its third, on while not muted', async () => {
    show()
    await userEvent.click(button())
    const switches = within(panel()!).getAllByRole('switch')
    expect(switches).toHaveLength(3)
    const sound = within(panel()!).getByRole('switch', { name: 'Sound' })
    expect(switches[2]).toBe(sound)
    expect(sound).toBeChecked()
    await userEvent.click(sound)
    expect(soundMuted()).toBe(true)
    expect(mute()).toHaveAttribute('aria-pressed', 'true')
    act(() => choose(false))
    expect(sound).toBeChecked()
    expect(sound.closest('[data-mutes]')).not.toBeNull()
  })

  test('the sound fails while its switch has the focus: the focus stays in the panel', async () => {
    show()
    await userEvent.click(button())
    act(() => within(panel()!).getByRole('switch', { name: 'Sound' }).focus())
    act(() => soundGone())
    expect(within(panel()!).queryByRole('switch', { name: 'Sound' })).toBeNull()
    expect(within(panel()!).getAllByRole('switch')[0]).toHaveFocus()
  })

  test('without sound in the browser there is neither', async () => {
    vi.stubGlobal('AudioContext', undefined)
    show()
    expect(screen.queryByRole('button', { name: 'Mute' })).toBeNull()
    await userEvent.click(button())
    expect(within(panel()!).queryByRole('switch', { name: 'Sound' })).toBeNull()
  })

  test('M mutes on the flight area, also during a landing, and the help names it', () => {
    show()
    fireEvent.keyDown(area(), { key: 'm', code: 'KeyM' })
    expect(soundMuted()).toBe(true)
    go(() => journey().land('/contact'))
    fireEvent.keyDown(area(), { key: 'm', code: 'KeyM' })
    expect(soundMuted()).toBe(false)
    expect(area()).toHaveAccessibleDescription(/M mutes the sound/)
  })

  test('beside an open card it leaves the Tab order, and the card has M', () => {
    show()
    go(() => {
      journey().land('/contact')
      journey().touchDown()
    })
    expect(mute()).toHaveAttribute('tabindex', '-1')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'm', code: 'KeyM' })
    expect(soundMuted()).toBe(true)
  })
})
