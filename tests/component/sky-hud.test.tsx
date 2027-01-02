import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { placeOfZone } from '../../src/sky/place.ts'
import { tonightAt } from '../../src/sky/tonight.ts'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { resetSound, soundStarts, soundMuted } from '../../src/state/sound.ts'
import { resetTerminalStore, terminalStore } from '../../src/state/terminal-store.ts'
import { stack } from '../../content/stack.ts'
import { STACK_CATEGORIES } from '../../src/lib/labels.ts'
import { announce, Announcer } from '../../src/ui/announcer.tsx'
import { wayIn } from '../../src/universe/observatory/way-in.ts'
import { SkyHud } from '../../src/universe/sky/hud.tsx'
import { sight } from '../../src/universe/sky/look.ts'
import { skyStore } from '../../src/universe/sky/store.ts'

// contracts/screen.md › The screen (FR-008, FR-013, FR-014, FR-031).
const journey = () => journeyStore().getState()
const [onBack, onPlain] = [vi.fn(), vi.fn()]
let calm = false
const night = Date.parse('2027-01-20T21:00:00Z')
const day = Date.parse('2027-01-20T12:00:00Z')
const over = (zone: string, now: number) =>
  act(() => skyStore().setState({ tonight: tonightAt(placeOfZone(zone), now) }))
const openMenu = () => userEvent.click(screen.getByRole('button', { name: 'Menu' }))
const arrive = () =>
  act(() => {
    journey().turnIn()
    journey().turned()
  })

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  localStorage.clear()
  vi.stubGlobal('AudioContext', class {})
  const matches = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }
  vi.stubGlobal('matchMedia', () => matches)
  resetSound()
  // The first press has come.
  soundStarts()
  resetJourneyStore()
  resetTerminalStore()
  calm = false
  Object.assign(wayIn, { say: announce, calm: () => calm })
  skyStore().setState({ lines: 'figures' })
  onBack.mockClear()
  onPlain.mockClear()
  sight.lens.size({ width: 1280, height: 800, layout: 'laptop' })
  sight.view.open(40)
  sight.view.within(sight.lens.room())
  render(
    <>
      <Announcer />
      <SkyHud onBack={onBack} onPlain={onPlain} />
    </>,
  )
  over('Europe/Madrid', night)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('the sky’s screen', () => {
  test('the bar, the sky and the caption', () => {
    arrive()
    expect(screen.getByRole('button', { name: /^Diegox/ })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Menu' })).toBeVisible()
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
    const mute = screen.getByRole('button', { name: 'Mute' })
    act(() => mute.focus())
    act(() => journey().turned())
    expect(mute).toHaveFocus()
  })

  test('a menu opened during the turn stays open; leaving closes it', async () => {
    act(() => journey().turnIn())
    await openMenu()
    act(() => journey().turned())
    expect(document.getElementById('menu')).not.toBeNull()
    expect(document.getElementById('menu')!.contains(document.activeElement)).toBe(true)
    act(() => journey().turnBack())
    expect(document.getElementById('menu')).toBeNull()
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

// contracts/screen.md › The screen: drag, keys, buttons (FR-016 to FR-019, FR-030).
describe('looking around', () => {
  const { view } = sight
  const area = () => screen.getByRole('group', { name: 'Tonight’s sky' })
  const dome = () => document.querySelector('.sky-dome')!
  const said = () => waitFor(() => screen.getByRole('status').textContent || Promise.reject())
  /** One finger or the mouse, along these points, 16 ms apart. */
  const drag = (on: Element, points: [number, number][], init: PointerEventInit = {}) => {
    const all = { bubbles: true, isPrimary: true, pointerId: 1, button: 0, buttons: 1, ...init }
    points.forEach(([clientX, clientY], i) =>
      fireEvent(
        on,
        new PointerEvent(i ? 'pointermove' : 'pointerdown', { ...all, clientX, clientY }),
      ),
    )
    const [clientX, clientY] = points.at(-1)!
    fireEvent(on, new PointerEvent('pointerup', { ...all, buttons: 0, clientX, clientY }))
  }
  beforeEach(() => {
    Element.prototype.setPointerCapture = () => {}
    calm = true
    arrive()
  })

  test('the sky follows the hand: dragged right one faces further left, dragged down further up', () => {
    drag(area(), [
      [400, 300],
      [460, 300],
    ])
    expect(view.turn).toBeLessThan(-3)
    expect(view.up).toBe(0)
    drag(area(), [
      [400, 300],
      [400, 380],
    ])
    expect(view.up).toBeGreaterThan(5)
  })

  test('only one finger and the first button turn it; a second finger ends the drag', () => {
    drag(
      area(),
      [
        [400, 300],
        [460, 300],
      ],
      { button: 2, buttons: 2 },
    )
    expect(view.turn).toBe(0)
    const touch = { bubbles: true, pointerType: 'touch', button: 0, buttons: 1 }
    const at = (type: string, id: number, x: number) =>
      fireEvent(
        area(),
        new PointerEvent(type, { ...touch, pointerId: id, isPrimary: id === 1, clientX: x }),
      )
    at('pointerdown', 1, 100)
    at('pointerdown', 2, 200)
    at('pointermove', 1, 160)
    expect(view.turn).toBe(0)
  })

  test('the arrow keys step, and leave the browser’s own combinations alone', async () => {
    fireEvent.keyDown(area(), { key: 'ArrowRight' })
    expect(view.turn).toBe(30)
    fireEvent.keyDown(area(), { key: 'ArrowLeft' })
    fireEvent.keyDown(area(), { key: 'ArrowLeft' })
    expect(view.turn).toBe(-30)
    expect(await said()).toBe('Facing south-east, looking halfway up')
    fireEvent.keyDown(area(), { key: 'ArrowUp' })
    expect(view.up).toBe(20)
    fireEvent.keyDown(area(), { key: 'ArrowDown' })
    expect(view.up).toBe(0)
    // Back, in most browsers.
    expect(fireEvent.keyDown(area(), { key: 'ArrowLeft', altKey: true })).toBe(true)
    expect(view.turn).toBe(-30)
  })

  test('a held key steps on in the pace of a step, also with reduced motion', () => {
    const key = (repeat: boolean, timeStamp: number) => {
      const event = new KeyboardEvent('keydown', { key: 'ArrowRight', repeat, bubbles: true })
      Object.defineProperty(event, 'timeStamp', { value: timeStamp })
      fireEvent(area(), event)
    }
    key(false, 10_000)
    for (let at = 10_030; at < 10_470; at += 30) key(true, at)
    expect(view.turn).toBe(30)
    key(true, 10_490)
    expect(view.turn).toBe(60)
  })

  test('a drag ends when the button is up unseen, or when the way back begins', () => {
    const send = (type: string, clientX: number, buttons: number) =>
      fireEvent(
        area(),
        new PointerEvent(type, {
          bubbles: true,
          isPrimary: true,
          pointerId: 1,
          button: 0,
          buttons,
          clientX,
        }),
      )
    send('pointerdown', 400, 1)
    send('pointermove', 430, 1)
    const { turn } = view
    expect(turn).toBeLessThan(0)
    send('pointermove', 500, 0)
    send('pointermove', 600, 0)
    expect(view.turn).toBe(turn)
    send('pointerdown', 400, 1)
    act(() => journey().turnBack())
    send('pointermove', 600, 1)
    expect(view.turn).toBe(turn)
  })

  test('the buttons do the same, and the top of the sky is said', async () => {
    const user = userEvent.setup()
    await openMenu()
    const press = (name: string) => user.click(screen.getByRole('button', { name }))
    await press('Look right')
    expect(view.turn).toBe(30)
    expect(await said()).toBe('Facing south-west, looking halfway up')
    await press('Look left')
    expect(view.turn).toBe(0)
    for (let i = 0; i < 3; i++) await press('Look up')
    expect(view.up).toBeCloseTo(sight.lens.room())
    await press('Look up')
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('This is the top of the sky'),
    )
    expect(screen.getByRole('button', { name: 'Look up' })).toBeEnabled()
    await press('Look down')
    expect(view.up).toBeLessThan(sight.lens.room())
    expect(screen.getByRole('group', { name: 'Look around' })).toHaveAccessibleDescription(
      /^Facing south/,
    )
  })

  test('during the turn nothing turns the view', () => {
    act(() => journey().turnBack())
    fireEvent.keyDown(area(), { key: 'ArrowRight' })
    drag(area(), [
      [400, 300],
      [460, 300],
    ])
    expect(view.turn).toBe(0)
  })

  test('a press on the observatory that moves is a drag', () => {
    drag(dome(), [
      [900, 600],
      [960, 600],
    ])
    fireEvent.click(dome())
    expect(onBack).not.toHaveBeenCalled()
    expect(view.turn).toBeLessThan(-3)
    const turned = view.turn
    drag(dome(), [
      [900, 600],
      [902, 600],
    ])
    fireEvent.click(dome())
    expect(onBack).toHaveBeenCalledTimes(1)
    // A press that trembles turns nothing.
    expect(view.turn).toBe(turned)
  })

  test('the Constellations switch', async () => {
    const user = userEvent.setup()
    await openMenu()
    const box = screen.getByRole('switch', { name: 'Constellations' })
    expect(box).toBeChecked()
    await user.click(box)
    expect(box).not.toBeChecked()
    expect(skyStore().getState().lines).toBe('none')
    await user.click(box)
    expect(skyStore().getState().lines).toBe('figures')
  })

  test('Skills turns Constellations off and the reverse; both may be off (FR-022)', async () => {
    const user = userEvent.setup()
    await openMenu()
    const box = (name: string) => screen.getByRole('switch', { name })
    const list = () => screen.queryByRole('list', { name: 'Skills in the sky' })
    expect(box('Skills')).not.toBeChecked()
    expect(list()).toBeNull()
    expect(box('Skills')).toHaveAccessibleDescription('Only one of the two shows at a time.')
    box('Skills').focus()
    await user.keyboard(' ')
    expect(box('Skills')).toBeChecked()
    expect(box('Skills')).toHaveFocus()
    expect(box('Constellations')).not.toBeChecked()
    const rows = within(list()!).getAllByRole('listitem')
    expect(rows).toHaveLength(STACK_CATEGORIES.length)
    STACK_CATEGORIES.forEach(([category, label], i) => {
      const tools = stack.filter((item) => item.category === category)
      const words = tools.map(({ name, tier }) => `${name} (${tier})`).join(', ')
      expect(rows[i]).toHaveTextContent(`${label}: ${words}`)
    })
    await user.click(box('Constellations'))
    expect(box('Skills')).not.toBeChecked()
    expect(box('Constellations')).toBeChecked()
    expect(list()).toBeNull()
    await user.click(box('Skills'))
    await user.click(box('Skills'))
    expect(skyStore().getState().lines).toBe('none')
  })
})

describe('the menu (feature 013)', () => {
  test('its entries, the sky’s own first (FR-003)', async () => {
    arrive()
    await openMenu()
    const menu = screen.getByRole('region', { name: 'Menu' })
    const names = [...menu.querySelectorAll('.menu-entries :is(button, label)')].map(
      (element) => element.getAttribute('aria-label') ?? element.textContent,
    )
    expect(names).toEqual([
      ...['Look left', 'Look right', 'Look up', 'Look down', 'Constellations', 'Skills'],
      ...['Terminal', 'Plain view', 'Always reduce motion'],
    ])
    expect(screen.getByRole('button', { name: 'Look left' })).toHaveFocus()
  })

  test('the arrows leave it open; Esc closes it first and only then leads back', async () => {
    const user = userEvent.setup()
    calm = true
    arrive()
    await openMenu()
    await user.click(screen.getByRole('button', { name: 'Look right' }))
    expect(sight.view.turn).toBeGreaterThan(0)
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    fireEvent.keyDown(document.activeElement!, { key: 'Escape', repeat: true })
    expect(screen.queryByRole('region', { name: 'Menu' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus()
    expect(onBack).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(onBack).toHaveBeenCalledOnce()
  })

  test('Plain view closes it first; the way back closes it too', async () => {
    arrive()
    await openMenu()
    await userEvent.click(screen.getByRole('button', { name: 'Plain view' }))
    expect(onPlain).toHaveBeenCalledOnce()
    expect(screen.queryByRole('region', { name: 'Menu' })).toBeNull()
    await openMenu()
    act(() => journey().turnBack())
    expect(screen.queryByRole('region', { name: 'Menu' })).toBeNull()
  })
})

test('the speaker stands beside the menu, and M works on the sky (feature 010)', () => {
  arrive()
  const mute = screen.getByRole('button', { name: 'Mute' })
  expect(mute.previousElementSibling).toHaveClass('flight-home')
  expect(mute.nextElementSibling).toBe(screen.getByRole('button', { name: 'Menu' }))
  const sky = screen.getByRole('group', { name: 'Tonight’s sky' })
  expect(sky).toHaveAccessibleDescription(/M mutes the sound/)
  expect(fireEvent.keyDown(sky, { key: 'm' })).toBe(false)
  expect(soundMuted()).toBe(true)
  expect(mute).toHaveAttribute('aria-pressed', 'true')
})
