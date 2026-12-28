import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { exactStore, resetExact } from '../../src/sky/exact.ts'
import { resetJourneyStore } from '../../src/state/journey-store.ts'
import { resetTerminalStore } from '../../src/state/terminal-store.ts'
import { SkySign } from '../../src/universe/observatory/sign.tsx'
import { placeWayIn, wayIn, type WayInPlace } from '../../src/universe/observatory/way-in.ts'
import { resetSkyFiles, skyFiles, type SkyModule } from '../../src/universe/sky-files.ts'

// contracts/screen.md › The sign (FR-001, FR-002, FR-033, FR-034).
const load = vi.fn(() => new Promise<SkyModule>(() => {}))
const onPress = vi.fn()
const sign = () => screen.getByRole('link', { hidden: true })
const dome = () => document.querySelector('.sky-dome')!
/** Focus as the browser shows it: by keyboard or not. */
const matches = Element.prototype.matches
const seen = (visible: boolean) => {
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, css: string) {
    return css === ':focus-visible' ? visible : matches.call(this, css)
  })
}

// jsdom lays nothing out.
let resize = () => {}
vi.stubGlobal(
  'ResizeObserver',
  class {
    constructor(resized: () => void) {
      resize = resized
    }
    observe() {}
    disconnect() {}
  },
)

beforeEach(() => {
  vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
    timeZone: 'Europe/Madrid',
  } as Intl.ResolvedDateTimeFormatOptions)
  resetJourneyStore()
  resetTerminalStore()
  resetSkyFiles(load)
  load.mockClear()
  onPress.mockClear()
  render(<SkySign onPress={onPress} />)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('the way in', () => {
  test('after “use my location” it says so', () => {
    act(() => exactStore.setState({ spot: { lat: 1, lon: 2 } }))
    expect(sign()).toHaveAccessibleName('Tonight’s sky over your location')
    act(resetExact)
    expect(sign()).toHaveAccessibleName('Tonight’s sky over Madrid')
  })

  test('a real link with the city, and nothing downloaded', () => {
    expect(sign()).toHaveAccessibleName('Tonight’s sky over Madrid')
    expect(sign()).toHaveAttribute('href', '/sky')
    expect(dome()).toHaveAttribute('aria-hidden', 'true')
    expect(load).not.toHaveBeenCalled()
    expect(wayIn.pointed).toBe(false)
  })

  test.each([
    ['the sign', () => sign()],
    ['the observatory', () => dome()],
  ])('pointing at %s lights it up and asks for the files; leaving settles it', (_name, target) => {
    fireEvent.pointerEnter(target(), { pointerType: 'mouse' })
    expect(wayIn.pointed).toBe(true)
    expect(sign()).toHaveAttribute('data-lit')
    expect(load).toHaveBeenCalledTimes(1)
    fireEvent.pointerLeave(target(), { pointerType: 'mouse' })
    expect(wayIn.pointed).toBe(false)
    expect(sign()).not.toHaveAttribute('data-lit')
  })

  test('a finger passing over it does nothing', () => {
    fireEvent.pointerEnter(sign(), { pointerType: 'touch' })
    expect(wayIn.pointed).toBe(false)
    expect(load).not.toHaveBeenCalled()
  })

  test('focus counts only while it shows', () => {
    seen(false)
    act(() => sign().focus())
    expect(wayIn.pointed).toBe(false)
    act(() => sign().blur())
    seen(true)
    act(() => sign().focus())
    expect(wayIn.pointed).toBe(true)
    act(() => sign().blur())
    expect(wayIn.pointed).toBe(false)
  })

  test('a press on either goes in; one with a modifier key is the browser’s', async () => {
    const user = userEvent.setup()
    await user.click(sign())
    await user.click(dome())
    expect(onPress).toHaveBeenCalledTimes(2)
    for (const key of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey']) {
      // Cancelled here, after the sign has had its say: jsdom can't open pages.
      const stop = (event: Event) => event.preventDefault()
      window.addEventListener('click', stop, { once: true })
      fireEvent.click(sign(), { [key]: true })
    }
    expect(onPress).toHaveBeenCalledTimes(2)
  })

  test('a new size draws again: under reduced motion no frame comes by itself', () => {
    const wake = vi.spyOn(wayIn, 'wake')
    resize()
    expect(wake).toHaveBeenCalled()
  })

  test('while the files are on their way it says so', () => {
    act(() => skyFiles().press({ go: vi.fn(), fail: vi.fn() }))
    expect(sign()).toHaveAccessibleName('Loading the sky over Madrid')
    expect(sign()).toHaveAttribute('aria-busy', 'true')
    act(() => skyFiles().forget())
    expect(sign()).not.toHaveAttribute('aria-busy')
  })

  test('the line ends at the telescope, and the sign leaves with the turn', () => {
    const place: WayInPlace = {
      layout: 'laptop',
      rest: { x: 1060, y: 560 },
      lens: { x: 1050, y: 550 },
      foot: { x: 1100, y: 620 },
      dome: 100,
      sign: 1,
    }
    placeWayIn(place)
    const end = () => document.querySelector('.sky-sign-thread')!.getAttribute('d')!.split('L')[1]
    expect(end()).toBe('1048 542')
    placeWayIn({ ...place, lens: { x: 1060, y: 552 } })
    expect(end()).toBe('1058 544')
    placeWayIn({ ...place, sign: 0 })
    expect(sign()).not.toBeVisible()
  })

  // FR-004: the sign covers none of the hero's text and buttons.
  test.each([
    ['a tall phone: beside the telescope, as drawn', 844, 550, '14px 523px', '1'],
    ['a shorter one: just under the text', 664, 418, '14px 426px', '1'],
    ['no room there: above the name, without its line', 568, 352, '14px 151px', '0'],
  ])('%s', (_, height, lens, translate, line) => {
    const text = { 844: [340, 490, 664], 664: [260, 420, 484], 568: [200, 403, 427] }[height]!
    const hero = document.createElement('div')
    hero.className = 'hero'
    const parts = ['hero-name', 'tagline', 'hero-actions'].map((name, i) => {
      const part = document.createElement('div')
      part.className = name
      part.getBoundingClientRect = () => ({ top: text[i], bottom: text[i] }) as DOMRect
      return part
    })
    hero.append(...parts)
    const layer = document.createElement('div')
    layer.className = 'universe-layer'
    document.body.append(hero, layer)
    Object.defineProperty(sign(), 'offsetHeight', { value: 43 })
    try {
      resize()
      placeWayIn({
        layout: 'phone',
        rest: { x: 60, y: lens },
        lens: { x: 60, y: lens },
        foot: { x: 100, y: lens + 60 },
        dome: 60,
        sign: 1,
      })
      expect(sign().style.translate).toBe(translate)
      expect(document.querySelector<SVGElement>('.sky-sign-line')!.style.opacity).toBe(line)
    } finally {
      hero.remove()
      layer.remove()
    }
  })

  test('another page forgets a press that waited', () => {
    act(() => skyFiles().press({ go: vi.fn(), fail: vi.fn() }))
    cleanup()
    expect(skyFiles().getState().waiting).toBe(false)
    expect(wayIn.pointed).toBe(false)
  })
})
