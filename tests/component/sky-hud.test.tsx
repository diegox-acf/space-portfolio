import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { placeOfZone } from '../../src/sky/place.ts'
import { tonightAt } from '../../src/sky/tonight.ts'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { resetTerminalStore, terminalStore } from '../../src/state/terminal-store.ts'
import { SkyHud } from '../../src/universe/sky/hud.tsx'
import { skyStore } from '../../src/universe/sky/store.ts'

// contracts/screen.md › The screen (FR-008, FR-013, FR-014, FR-031).
const journey = () => journeyStore().getState()
const [onBack, onPlain] = [vi.fn(), vi.fn()]
const night = Date.parse('2027-01-20T21:00:00Z')
const day = Date.parse('2027-01-20T12:00:00Z')
const over = (zone: string, now: number) =>
  act(() => skyStore().setState({ tonight: tonightAt(placeOfZone(zone), now) }))
const arrive = () =>
  act(() => {
    journey().turnIn()
    journey().turned()
  })

beforeEach(() => {
  resetJourneyStore()
  resetTerminalStore()
  onBack.mockClear()
  onPlain.mockClear()
  render(<SkyHud onBack={onBack} onPlain={onPlain} />)
  over('Europe/Madrid', night)
})
afterEach(() => cleanup())

describe('the sky’s screen', () => {
  test('the bar, the sky and the caption', () => {
    arrive()
    expect(screen.getByRole('button', { name: /^Diegox/ })).toBeVisible()
    expect(screen.getByRole('button', { name: /Terminal/ })).toBeVisible()
    expect(screen.getByRole('button', { name: 'plain view' })).toBeVisible()
    expect(screen.getByRole('group', { name: 'Tonight’s sky' })).toHaveAttribute('tabindex', '0')
    const strip = screen.getByRole('region', { name: 'Sky controls' })
    expect(strip).toHaveTextContent('Tonight’s sky from Madrid')
    expect(strip).not.toHaveTextContent('22:00')
  })

  test('by day the caption says which moment it shows', () => {
    over('Europe/Madrid', day)
    expect(screen.getByRole('region', { name: 'Sky controls' })).toHaveTextContent(
      'The sun is up; showing tonight at 22:00',
    )
  })

  test('somebody who went to the bar during the turn stays there', () => {
    act(() => journey().turnIn())
    const plain = screen.getByRole('button', { name: 'plain view' })
    act(() => plain.focus())
    act(() => journey().turned())
    expect(plain).toHaveFocus()
  })

  test('arriving puts the focus on the sky', () => {
    act(() => journey().turnIn())
    expect(document.querySelector('.sky-hud')).toHaveAttribute('data-journey', 'turning')
    expect(screen.getByRole('group', { name: 'Tonight’s sky' })).not.toHaveFocus()
    act(() => journey().turned())
    expect(screen.getByRole('group', { name: 'Tonight’s sky' })).toHaveFocus()
  })

  test('"Diegox", the observatory and Esc lead back', async () => {
    const user = userEvent.setup()
    arrive()
    await user.click(screen.getByRole('button', { name: /^Diegox/ }))
    await user.click(document.querySelector('.sky-dome')!)
    await user.keyboard('{Escape}')
    expect(onBack).toHaveBeenCalledTimes(3)
  })

  test('Esc belongs to the terminal while it is open', () => {
    arrive()
    act(() => terminalStore().setState({ phase: 'open' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onBack).not.toHaveBeenCalled()
  })

  test('a screen reader gets what is up tonight', () => {
    arrive()
    expect(screen.getByRole('heading', { name: 'The Moon' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Planets' })).toBeInTheDocument()
    expect(screen.getByText(/Orion/)).toBeInTheDocument()
  })
})
