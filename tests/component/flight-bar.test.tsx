import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { resetSound, soundStarts, soundMuted } from '../../src/state/sound.ts'
import { resetTerminalStore } from '../../src/state/terminal-store.ts'
import { SystemHud } from '../../src/universe/system/hud/hud.tsx'

// The flight's bar and its speaker; the menu itself is in menu.test.tsx.
vi.mock('next/navigation', () => ({
  usePathname: () => '/system',
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}))

const journey = () => journeyStore().getState()
const go = (step: () => void) => act(step)
const menu = () => screen.getByRole('button', { name: 'Menu' })
const autopilot = () => screen.getByRole('button', { name: 'Autopilot' })
const area = () => document.getElementById('flight-area')!
const onSky = vi.fn()
const show = () =>
  render(<SystemHud onObservatory={vi.fn()} onSky={onSky} onPlain={vi.fn()} onPage={vi.fn()} />)

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('sp:hints', JSON.stringify(['flight']))
  resetJourneyStore()
  resetTerminalStore()
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: !query.includes('coarse') && !query.includes('reduced'),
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

  test('the bar: patch, Autopilot, speaker, menu (feature 013)', () => {
    show()
    const bar = document.querySelector('.flight-bar')!
    expect([...bar.children]).toEqual([
      screen.getByRole('button', { name: /^Diegox/ }),
      autopilot(),
      mute(),
      menu(),
    ])
  })

  test('without sound in the browser the menu takes its place', () => {
    vi.stubGlobal('AudioContext', undefined)
    show()
    expect(screen.queryByRole('button', { name: 'Mute' })).toBeNull()
    expect(menu().previousElementSibling).toBe(autopilot())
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
    const speaker = document.querySelector('.mute-button')
    expect(speaker).toHaveAttribute('tabindex', '-1')
    expect(speaker).toHaveAttribute('aria-hidden', 'true')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'm', code: 'KeyM' })
    expect(soundMuted()).toBe(true)
  })
})
