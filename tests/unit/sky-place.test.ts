import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { askLocation, canAskLocation } from '../../src/sky/ask-location.ts'
import { cityOf, deviceZone } from '../../src/sky/city.ts'
import { ZONES } from '../../src/sky/data/zones.ts'
import { exactStore, resetExact } from '../../src/sky/exact.ts'
import { GREENWICH, placeNow, placeOfZone } from '../../src/sky/place.ts'

// data-model.md › Place; research R3 (FR-013).
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('the city on the sign', () => {
  test.each([
    ['Europe/Madrid', 'Madrid'],
    ['America/La_Paz', 'La Paz'],
    ['America/Argentina/Buenos_Aires', 'Buenos Aires'],
    ['Asia/Calcutta', 'Kolkata'],
    ['Europe/Kiev', 'Kyiv'],
    ['Australia/Victoria', 'Victoria'],
    ['Australia/South', 'Adelaide'],
    ['Asia/Saigon', 'Ho Chi Minh City'],
  ])('%s is %s', (zone, city) => expect(cityOf(zone)).toBe(city))

  test.each(['UTC', 'Etc/GMT+3', 'GMT', '', undefined])('%s has none: Greenwich', (zone) =>
    expect(cityOf(zone)).toBe('Greenwich'),
  )

  test('every name reads like a name', () => {
    const names = ZONES.split('\n').map((line) => cityOf(line.split(' ')[0]))
    expect(names.filter((name) => !/^\p{Lu}[\p{L}’. -]+$/u.test(name))).toEqual([])
    // The longest one still has to fit on the sign and in the caption.
    expect(Math.max(...names.map((name) => name.length))).toBeLessThanOrEqual(20)
  })

  test('a browser that hides its zone', () => {
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(cityOf(deviceZone())).toBe('Greenwich')
  })
})

describe('the place', () => {
  test('a zone has its city’s place, an old spelling the same one', () => {
    expect(placeOfZone('America/La_Paz')).toEqual({
      lat: -16.5,
      lon: -68.2,
      from: 'zone',
      name: 'La Paz',
    })
    expect(placeOfZone('Asia/Calcutta')).toEqual(placeOfZone('Asia/Kolkata'))
  })

  test.each(['UTC', 'Europe/Nowhere', 'Europe', undefined])('%s: Greenwich', (zone) =>
    expect(placeOfZone(zone)).toEqual(GREENWICH),
  )

  test('the first and the last line of the table are found too', () => {
    const lines = ZONES.split('\n')
    for (const line of [lines[0]!, lines.at(-1)!])
      expect(placeOfZone(line.split(' ')[0]).from).toBe('zone')
  })
})

// data-model.md › The exact location's states; research R13 (FR-024 to FR-026).
describe('the exact location', () => {
  const request = vi.fn<Geolocation['getCurrentPosition']>()
  const query = vi.fn<() => Promise<{ state: string }>>()
  const asked = () => vi.waitFor(() => expect(request).toHaveBeenCalled())
  const state = () => exactStore.getState()
  /** The answer has gone through its promises. */
  const heard = () => new Promise((done) => setTimeout(done))
  const answer = (latitude: number, longitude: number) => {
    request.mock.lastCall![0]({ coords: { latitude, longitude } } as GeolocationPosition)
    return heard()
  }
  const refuse = (code: number) => {
    request.mock.lastCall![1]!({ code, message: '' } as GeolocationPositionError)
    return heard()
  }
  const browser = (parts: object) => vi.stubGlobal('navigator', parts)

  beforeEach(() => {
    resetExact()
    request.mockReset()
    query.mockReset().mockResolvedValue({ state: 'prompt' })
    browser({ geolocation: { getCurrentPosition: request }, permissions: { query } })
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      timeZone: 'Europe/Madrid',
    } as Intl.ResolvedDateTimeFormatOptions)
  })

  test('nothing is asked by itself: the zone’s city', () => {
    expect(placeNow().name).toBe('Madrid')
    expect(query).not.toHaveBeenCalled()
    expect(request).not.toHaveBeenCalled()
  })

  test('a press asks once, roughly, with a time limit', async () => {
    void askLocation()
    void askLocation()
    expect(state().asking).toBe(true)
    await asked()
    void askLocation()
    expect(request).toHaveBeenCalledTimes(1)
    expect(request.mock.lastCall![2]).toEqual({
      enableHighAccuracy: false,
      timeout: 15_000,
      maximumAge: 600_000,
    })
  })

  test('allowed: that place, for the rest of the visit', async () => {
    void askLocation()
    await asked()
    await answer(-33.9, 18.4)
    expect(state()).toEqual({ spot: { lat: -33.9, lon: 18.4 }, asking: false, no: null })
    expect(placeNow()).toEqual({ lat: -33.9, lon: 18.4, from: 'exact', name: 'your location' })
  })

  test.each([
    [1, 'refused'],
    [2, 'failed'],
    [3, 'timeout'],
  ] as const)('error %i: %s, and the guess stays', async (code, no) => {
    void askLocation()
    await asked()
    await refuse(code)
    expect(state()).toEqual({ spot: null, asking: false, no })
    expect(placeNow().name).toBe('Madrid')
    // The button stays usable, and the old answer goes with the next press.
    void askLocation()
    expect(state()).toEqual({ spot: null, asking: true, no: null })
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  })

  test('a position that is none counts as not found', async () => {
    void askLocation()
    await asked()
    await answer(NaN, 0)
    expect(state()).toMatchObject({ spot: null, no: 'failed' })
  })

  test('blocked before the press: no question', async () => {
    query.mockResolvedValue({ state: 'denied' })
    await askLocation()
    expect(state()).toEqual({ spot: null, asking: false, no: 'blocked' })
    expect(request).not.toHaveBeenCalled()
  })

  test('a browser that can’t tell the permission is asked all the same', async () => {
    query.mockRejectedValue(new TypeError('unknown'))
    void askLocation()
    await asked()
    resetExact()
    browser({ geolocation: { getCurrentPosition: request } })
    void askLocation()
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  })

  test('a later no keeps the place that was given', async () => {
    void askLocation()
    await asked()
    await answer(10, 20)
    void askLocation()
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    await refuse(3)
    expect(state()).toEqual({ spot: { lat: 10, lon: 20 }, asking: false, no: 'timeout' })
  })

  test('a question closed without an answer: a later press asks again, and only its no counts', async () => {
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1_000_000)
    void askLocation()
    await asked()
    const first = request.mock.lastCall!
    clock.mockReturnValue(1_014_999)
    void askLocation()
    await heard()
    expect(request).toHaveBeenCalledTimes(1)
    clock.mockReturnValue(1_015_000)
    void askLocation()
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    first[1]!({ code: 1, message: '' } as GeolocationPositionError)
    await heard()
    expect(state()).toEqual({ spot: null, asking: true, no: null })
    await answer(3, 4)
    expect(state()).toEqual({ spot: { lat: 3, lon: 4 }, asking: false, no: null })
  })

  test('a late yes to the first question counts, and ends the second', async () => {
    const clock = vi.spyOn(performance, 'now').mockReturnValue(2_000_000)
    void askLocation()
    await asked()
    const first = request.mock.lastCall!
    clock.mockReturnValue(2_020_000)
    void askLocation()
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    first[0]({ coords: { latitude: 1, longitude: 2 } } as GeolocationPosition)
    await heard()
    await refuse(1)
    expect(state()).toEqual({ spot: { lat: 1, lon: 2 }, asking: false, no: null })
  })

  test('not offered where the browser has no location', async () => {
    expect(canAskLocation()).toBe(true)
    browser({})
    expect(canAskLocation()).toBe(false)
    await askLocation()
    expect(state().asking).toBe(false)
  })
})
