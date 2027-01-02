import { PLANET_404 } from '../../lib/planet-404.ts'
import { HOME, type JourneyState, type Phase } from '../../state/journey-store.ts'

// What the address does when the journey settles (contracts/routes.md rules 3–7 and 12, D-095):
// a card adds one entry; leaving it goes back to the flight it was opened from, or replaces it.

export interface Settled {
  phase: Phase
  /** The destination whose card is open. */
  at: string | null
  /** The address now. */
  path: string
  /** Where the ship is on its way to: the address waits for it. */
  wanted: string | null
  /** This address was pushed from `/system` by a landing, so that entry is right behind it. */
  openedFromFlight: boolean
  /** Beyond the edge, and how the ship came there. */
  outside: JourneyState['outside']
  /** This is the wrong address the flight began at (feature 011, not-found.md N6 to N11). */
  wrong: boolean
}

export type AddressChange = 'none' | 'push' | 'back' | 'replace'

/** Pages the journey moves away from by itself; the others park it, or have their own rules. */
const landable = (path: string) =>
  /^\/(about|now|experience|stack|contact|dev\/null|(projects|experiments|extras)\/[^/]+)$/.test(
    path,
  )

export function settle(now: Settled): AddressChange {
  const { phase, at, path, wanted, openedFromFlight, outside, wrong } = now
  // Planet 404 has no address: on the way there and on it, it is free flight (feature 011, P1, P2).
  const beyond = at === PLANET_404
  if (phase === 'landed' && !beyond) return at !== null && at !== path ? 'push' : 'none'
  if (phase !== 'flying' && phase !== 'approaching' && phase !== 'landed') return 'none'
  if (wanted !== null && wanted !== PLANET_404 && wanted !== HOME) return 'none'
  // Lost beside the planet, the wrong address stays until the ship is on its way home.
  if (wrong && outside === 'lost' && wanted !== HOME) return 'none'
  if (!wrong && !landable(path)) return 'none'
  return openedFromFlight ? 'back' : 'replace'
}

// The sky's own address (feature 009, contracts/routes.md K1 to K5 and K15): it follows on the way in,
// and leads on the way back.

type Turning = Pick<JourneyState, 'phase' | 'turn'>

export interface SkyNow extends Turning {
  path: string
  /** The entry behind `/sky` is the hero: it was opened from there. */
  onHero: boolean
  /** An address the journey asked for hasn't arrived yet. */
  waiting: boolean
}

/** "Diegox", the observatory or Esc: turn round at once, or let the address lead. */
export function skyHome({
  phase,
  turn,
  path,
  onHero,
  waiting,
}: SkyNow): 'none' | 'turn' | 'wait' | 'back' | 'push' {
  if (phase !== 'sky' && !(phase === 'turning' && turn === 'in')) return 'none'
  // Its address was never added (K2).
  if (phase === 'turning' && path === '/') return 'turn'
  // `/sky` is on its way: Back now would leave past the hero.
  if (waiting) return 'wait'
  return onHero ? 'back' : 'push'
}

/** The address has changed while the sky, or a turn, shows. */
export function skyLed({ phase, turn }: Turning, to: string, popped: boolean) {
  if (phase !== 'sky' && phase !== 'turning') return 'none'
  if (to === '/') return turn === 'out' ? 'none' : 'out'
  // Forward again on the way back.
  if (to === '/sky') return popped && turn === 'out' ? 'in' : 'none'
  return 'leave'
}
