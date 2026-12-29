// The place the visitor gave with "use my location" (data-model.md › The exact location's states). It
// stays in this variable for the visit: never in storage, an address, a log or a request (FR-025). Small,
// because the sign on the landing page reads it too.
import { createStore } from 'zustand/vanilla'
import type { Spot } from './horizon.ts'

/** Why there is no place: they said no, now or earlier, or the browser couldn't find it. */
export type NoLocation = 'refused' | 'blocked' | 'failed' | 'timeout'

export interface Exact {
  spot: Spot | null
  /** The browser hasn't answered yet. */
  asking: boolean
  /** The last answer, when it was no. */
  no: NoLocation | null
}

const NOTHING: Exact = { spot: null, asking: false, no: null }
export const exactStore = createStore<Exact>()(() => NOTHING)

/** For tests: a new visit. */
export const resetExact = () => exactStore.setState(NOTHING)

/** For the caption and the sign, in place of a city. */
export const YOUR_LOCATION = 'your location'
