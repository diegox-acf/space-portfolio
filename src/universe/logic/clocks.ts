import { motion } from '../../../tokens/generated/tokens.ts'

// The System's two clocks (data-model.md › Clocks, D-085): the date is read once, when the System
// mounts, and every later place is that date plus the time flown at one of two rates.

/** Real ms per flown second: Mercury's year in `clocks.mercury`, the station's orbit in `clocks.station`. */
const PLANET_RATE = (87.969 * 864e5) / motion.clocks.mercury
const LOCAL_RATE = (92.7 * 60e3) / motion.clocks.station

export interface Clocks {
  /** The visit's date, in ms. */
  readonly start: number
  /** Seconds of flight so far. Frames that aren't drawn add nothing. */
  flown: number
  /** The date for planets, Pluto, the comet and the belts, in ms. */
  planetDate: number
  /** The date for everything that circles or spins near a planet, in ms. */
  localDate: number
  /** One frame. Reduced motion slows both clocks from here on, without a jump. */
  step: (dt: number, reduced: boolean) => void
}

export function createClocks(start: number): Clocks {
  /** Flown seconds at the full rate: what the two dates grow from. */
  let run = 0
  const clocks: Clocks = {
    start,
    flown: 0,
    planetDate: start,
    localDate: start,
    step: (dt, reduced) => {
      clocks.flown += dt
      run += dt * (reduced ? motion.orbits.reduced : 1)
      clocks.planetDate = start + run * PLANET_RATE
      clocks.localDate = start + run * LOCAL_RATE
    },
  }
  return clocks
}
