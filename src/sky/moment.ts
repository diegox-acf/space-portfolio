// The time the sky is drawn for (data-model.md › Moment): now, or tonight at 22:00 while the sun is up.
import { sunAt } from './bodies.ts'
import type { Spot } from './horizon.ts'

export interface Moment {
  /** In ms. */
  time: number
  /** `now` follows the clock; `tonight` stays. */
  why: 'now' | 'tonight'
}

/** The sun's upper edge touches the horizon here, with the air's bending: sunrise and sunset. */
const SUNSET = -0.833
/** The hour the day's sky is shown for, on the device's clock. */
export const EVENING = 22

export const sunIsUp = (time: number, spot: Spot) => sunAt(time, spot).alt > SUNSET

export function momentFor(now: number, spot: Spot): Moment {
  if (!sunIsUp(now, spot)) return { time: now, why: 'now' }
  const evening = new Date(now)
  return { time: evening.setHours(EVENING, 0, 0, 0), why: 'tonight' }
}
