import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { LocationButton } from '../../src/plain/sky/location-button.tsx'
import { TonightSummary } from '../../src/plain/sky/tonight-summary.tsx'
import { exactStore, resetExact } from '../../src/sky/exact.ts'
import { placeOfZone } from '../../src/sky/place.ts'

// contracts/screen.md › "use my location" (FR-024, FR-026).
const request = vi.fn<Geolocation['getCurrentPosition']>()
// jsdom doesn't scroll.
const intoView = vi.fn()
Element.prototype.scrollIntoView = intoView
let permission = 'prompt'
const madrid = placeOfZone('Europe/Madrid')
const button = () => screen.getByRole('button')
const note = () => screen.getByRole('status')
const press = async () => {
  await userEvent.click(button())
  await vi.waitFor(() => expect(request).toHaveBeenCalled())
}
const refuse = (code: number) =>
  act(async () => request.mock.lastCall![1]!({ code, message: '' } as GeolocationPositionError))
const allow = (latitude: number, longitude: number) =>
  act(async () =>
    request.mock.lastCall![0]({ coords: { latitude, longitude } } as GeolocationPosition),
  )

beforeEach(() => {
  resetExact()
  request.mockReset()
  intoView.mockReset()
  permission = 'prompt'
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition: request },
  })
  Object.defineProperty(navigator, 'permissions', {
    configurable: true,
    value: { query: () => Promise.resolve({ state: permission }) },
  })
  vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
    timeZone: 'Europe/Madrid',
  } as Intl.ResolvedDateTimeFormatOptions)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'geolocation')
  Reflect.deleteProperty(navigator, 'permissions')
})

describe('the button', () => {
  test('in the sky’s strip it is an icon with the same name (feature 013, FR-009)', async () => {
    render(<LocationButton place={madrid} round />)
    expect(screen.getByRole('button', { name: 'use my location' })).toHaveClass('sky-locate')
    expect(button().querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    await press()
    expect(button()).toHaveAccessibleName('waiting for your browser')
    await refuse(1)
    expect(note()).toBeVisible()
    expect(note()).not.toBeEmptyDOMElement()
  })

  test('while the browser asks, it says so and keeps the focus', async () => {
    render(<LocationButton place={madrid} />)
    expect(button()).toHaveTextContent('use my location')
    expect(note()).toBeEmptyDOMElement()
    await press()
    expect(button()).toHaveTextContent('waiting for your browser')
    expect(button()).toHaveAttribute('aria-busy', 'true')
    // The browser's own question is read out; twice the same words would only be in its way.
    expect(note()).toBeEmptyDOMElement()
    expect(button()).toHaveFocus()
    await userEvent.click(button())
    expect(request).toHaveBeenCalledTimes(1)
  })

  test('a refusal scrolls into view: the strip may be too low for it', async () => {
    render(<LocationButton place={madrid} />)
    await press()
    expect(intoView).not.toHaveBeenCalled()
    await refuse(1)
    expect(intoView).toHaveBeenCalledWith({ block: 'nearest' })
  })

  test.each([
    [1, 'No location, so this stays the sky over Madrid'],
    [2, 'Your location couldn’t be found'],
    [3, 'Your location couldn’t be found'],
  ])('answer %i: %s', async (code, words) => {
    render(<LocationButton place={madrid} />)
    await press()
    await refuse(code)
    expect(note()).toHaveTextContent(words)
    expect(button()).toHaveTextContent('use my location')
    expect(button()).not.toHaveAttribute('aria-busy')
  })

  test('blocked earlier', async () => {
    permission = 'denied'
    render(<LocationButton place={madrid} />)
    await userEvent.click(button())
    await vi.waitFor(() =>
      expect(note()).toHaveTextContent('Your browser blocks the location for this site'),
    )
    expect(request).not.toHaveBeenCalled()
  })

  test('allowed: only a screen reader hears it, the caption shows it', async () => {
    render(<LocationButton place={madrid} />)
    await press()
    await allow(48, 2)
    expect(note()).toHaveTextContent('Tonight’s sky from your location')
    expect(note()).toHaveClass('sr-only')
  })

  test('an old answer isn’t shown the next time', async () => {
    const { unmount } = render(<LocationButton place={madrid} />)
    await press()
    await refuse(2)
    unmount()
    render(<LocationButton place={madrid} />)
    expect(note()).toBeEmptyDOMElement()
  })

  test('an answer that comes after leaving isn’t shown either', async () => {
    const { unmount } = render(<LocationButton place={madrid} />)
    await press()
    unmount()
    await refuse(1)
    render(<LocationButton place={madrid} />)
    expect(note()).toBeEmptyDOMElement()
    expect(button()).toHaveTextContent('use my location')
  })

  test('not offered where the browser has no location', () => {
    Reflect.deleteProperty(navigator, 'geolocation')
    render(<LocationButton place={madrid} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})

test('the page follows: the same summary, for the new place', async () => {
  render(<TonightSummary />)
  expect(
    await screen.findByText(/^Tonight’s sky from Madrid\./, {}, { timeout: 5000 }),
  ).toBeVisible()
  const before = button()
  await press()
  await allow(-33.9, 18.4)
  expect(await screen.findByText(/^Tonight’s sky from your location\./)).toBeVisible()
  expect(button()).toBe(before)
  expect(exactStore.getState().spot).toEqual({ lat: -33.9, lon: 18.4 })
})
