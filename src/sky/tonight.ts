// What is up for a place and a moment (data-model.md › Tonight). The sky, the page, the terminal and the
// screen readers' text all read this one object, so they always say the same.
import { moonAt, planetAt, PLANETS, type MoonSeen, type PlanetName, type Seen } from './bodies.ts'
import { FIGURES } from './data/figures.ts'
import { fromStars, onEquator, turned, type Spot } from './horizon.ts'
import { momentFor, type Moment } from './moment.ts'
import { phaseName, type MoonPhase } from './phase.ts'
import type { Place } from './place.ts'

export interface Tonight {
  place: Place
  moment: Moment
  moon: { phase: MoonPhase; lit: number; up: boolean } & Pick<MoonSeen, 'az' | 'alt'>
  /** Only those above the horizon. */
  planets: ({ name: PlanetName } & Pick<Seen, 'az' | 'alt'>)[]
  /** Only whole ones above the horizon, the brightest first. */
  figures: string[]
}

export function figuresUp(time: number, spot: Spot): string[] {
  const turn = fromStars(time, spot)
  return FIGURES.filter(([, points]) => {
    for (let i = 0; i < points.length; i += 2)
      if (turned(turn, ...onEquator(points[i]!, points[i + 1]!))[2] <= 0) return false
    return true
  }).map(([name]) => name)
}

/** For `now`; a sky that stays open keeps the choice it made when it opened. */
export function tonightAt(place: Place, now: number, moment = momentFor(now, place)): Tonight {
  const { lit, age, az, alt } = moonAt(moment.time, place)
  return {
    place,
    moment,
    moon: { phase: phaseName(age), lit: Math.round(lit), up: alt > 0, az, alt },
    planets: PLANETS.map((name) => {
      const { az, alt } = planetAt(name, moment.time, place)
      return { name, az, alt }
    }).filter((planet) => planet.alt > 0),
    figures: figuresUp(moment.time, place),
  }
}
