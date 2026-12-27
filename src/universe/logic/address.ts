import type { Phase } from '../../state/journey-store.ts'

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
}

export type AddressChange = 'none' | 'push' | 'back' | 'replace'

/** Pages the journey moves away from by itself; the others park it, or have their own rules. */
const landable = (path: string) =>
  /^\/(about|now|experience|stack|contact|dev\/null|(projects|experiments|extras)\/[^/]+)$/.test(
    path,
  )

export function settle({ phase, at, path, wanted, openedFromFlight }: Settled): AddressChange {
  if (phase === 'landed') return at !== null && at !== path ? 'push' : 'none'
  if (phase !== 'flying' && phase !== 'approaching') return 'none'
  if (wanted !== null || !landable(path)) return 'none'
  return openedFromFlight ? 'back' : 'replace'
}
