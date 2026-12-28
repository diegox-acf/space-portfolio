import { afterEach, describe, expect, test } from 'vitest'
import { momentFor } from '../../src/sky/moment.ts'

// data-model.md › Moment (FR-014, FR-015). 22:00 is on the device's clock.
const zone = process.env.TZ
afterEach(() => {
  process.env.TZ = zone
})
const on = (tz: string, time: string, lat: number, lon: number) => {
  process.env.TZ = tz
  const now = Date.parse(time)
  return { now, moment: momentFor(now, { lat, lon }) }
}

describe('the moment the sky is drawn for', () => {
  test('at night: now', () => {
    const { now, moment } = on('Europe/Madrid', '2026-12-28T21:00:00Z', 40.4, -3.7)
    expect(moment).toEqual({ time: now, why: 'now' })
  })

  test('by day: that date at 22:00 on the clock', () => {
    const { moment } = on('America/La_Paz', '2026-12-28T15:00:00Z', -16.5, -68.2)
    expect(moment).toEqual({ time: Date.parse('2026-12-28T22:00:00-04:00'), why: 'tonight' })
  })

  test('just before and after sunset in Madrid (17:55 on that day)', () => {
    expect(on('Europe/Madrid', '2026-12-28T16:50:00Z', 40.4, -3.7).moment.why).toBe('tonight')
    expect(on('Europe/Madrid', '2026-12-28T17:00:00Z', 40.4, -3.7).moment.why).toBe('now')
  })

  test('a sun that never sets: still 22:00', () => {
    const { moment } = on('Europe/Oslo', '2027-06-21T23:30:00Z', 69.6, 18.9)
    expect(moment).toEqual({ time: Date.parse('2027-06-22T22:00:00+02:00'), why: 'tonight' })
  })

  test('a sun that never rises: now, also at noon', () => {
    expect(on('Europe/Oslo', '2026-12-21T11:00:00Z', 69.6, 18.9).moment.why).toBe('now')
  })

  test('a place far from the clock: its sun decides, the clock gives the hour', () => {
    const { moment } = on('Europe/Madrid', '2026-12-28T02:00:00Z', -33.9, 151.2)
    expect(moment).toEqual({ time: Date.parse('2026-12-28T22:00:00+01:00'), why: 'tonight' })
  })
})
