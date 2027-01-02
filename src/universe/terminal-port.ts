// How the universe answers the terminal (feature 005, data-model.md › Port): where the visitor is, and
// the trip to a place. It asks the journey for what the hero, the autopilot and the cards ask for, so
// the address, Back, the announcements and the focus follow feature 004's rules (research R5).
import { experiments, extras, projects } from '../../content/index.ts'
import { destinationPaths } from '../lib/destinations.ts'
import { PLANET_404 } from '../lib/planet-404.ts'
import { atPlace, inFlight, type JourneyState } from '../state/journey-store.ts'
import { SKY } from '../state/start-decision.ts'
import type { Port } from '../state/terminal-store.ts'

export interface PortDeps {
  journey: () => JourneyState
  /** The address is at rest. */
  settled: () => boolean
  /** At least half of the hero's stage shows; else the visitor is reading (D-092). */
  heroOnScreen: () => boolean
  /** The poster swap to another page of the site (feature 004's rules 15 and 16). */
  openPage: (path: string) => void
  /** Parks the flight and shows the plain map. */
  parkOnMap: () => void
  /** The sky takes the keyboard, as after a pick in the autopilot. */
  focusFlight: () => void
  /** The way in on the hill (feature 009, K16). */
  enterSky: () => void
  /** Home, and into the sky (K17). */
  flyToSky: () => void
}

/** Where the ship can land; Planet 404 is on no list of them (feature 011). */
const PLACES = new Set([...destinationPaths({ projects, experiments, extras }), PLANET_404])

export function createPort(deps: PortDeps): Port {
  const { journey, settled, heroOnScreen, openPage, parkOnMap, focusFlight, enterSky, flyToSky } =
    deps
  const inSpace = () => {
    const { phase } = journey()
    return phase === 'hero' ? heroOnScreen() : phase === 'sky' || inFlight(phase) || atPlace(phase)
  }
  return {
    ready: () => {
      const { phase } = journey()
      const resting =
        phase === 'hero' ||
        phase === 'sky' ||
        phase === 'parked' ||
        phase === 'landed' ||
        inFlight(phase)
      return resting && settled()
    },
    here: () => {
      if (!inSpace()) return null
      const { phase, at } = journey()
      const hill = phase === 'hero' ? '/' : phase === 'sky' ? SKY : null
      return { space: true, at: phase === 'landed' ? at : hill }
    },
    go: (path) => {
      if (!inSpace()) return false
      const { phase, at, continueFlight, fly, takeOff, want } = journey()
      if (path === SKY) {
        if (phase === 'hero') enterSky()
        else if (phase !== 'sky') flyToSky()
      } else if (!PLACES.has(path)) openPage(path)
      else if (phase === 'hero' || phase === 'sky') continueFlight(path)
      else if (inFlight(phase)) {
        fly(path)
        focusFlight()
      } else if (phase === 'takingOff') want(path)
      // The card that is open only has to show again.
      else if (at !== path) takeOff(path)
      return true
    },
    showMap: () => {
      const { phase } = journey()
      if (!inFlight(phase) && phase !== 'landed') return false
      parkOnMap()
      return true
    },
  }
}
