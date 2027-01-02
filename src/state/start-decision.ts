// What the site does on a page view (data-model.md › Start decision; FR-002, FR-003, FR-021, D-058,
// D-059). A pure function: the universe gate gathers the inputs and acts on the result.
import type { Tier } from './tier.ts'
import type { ViewChoice } from './view-choice.ts'

/** `start` opens the hero; `arrive` prints the System in over the page (feature 004, FR-032). */
export type StartResult = 'unavailable' | 'offer' | 'start' | 'arrive'

export interface StartInput {
  route: string
  /** The route is a place in the System, `/system` (contracts/routes.md rules 21 and 22) or `/sky`. */
  arrivable: boolean
  /** The device tier, or null when the device check hasn't run (plain view remembered). */
  tier: Tier | null
  /** The head script's quick check: does the browser have WebGL2 at all? */
  quickWebGL2: boolean
  remembered: ViewChoice | null
  plainThisVisit: boolean
  failedThisVisit: boolean
  /** Data saver on or a slow connection (`Capability.slow`). */
  constrained: boolean
}

export function decideStart(input: StartInput): StartResult {
  const {
    route,
    arrivable,
    tier,
    quickWebGL2,
    remembered,
    plainThisVisit,
    failedThisVisit,
    constrained,
  } = input
  if (tier === 'none') return 'unavailable'
  // Row 2: with plain view remembered no universe file is fetched, so the quick check decides.
  if (remembered === 'plain') return quickWebGL2 ? 'offer' : 'unavailable'
  if (tier === null) throw new Error('decideStart: the device check must run first')
  if (route !== '/' && !arrivable) return 'offer'
  const begin = route === '/' ? 'start' : 'arrive'
  if (plainThisVisit || failedThisVisit) return 'offer'
  if (remembered === 'universe') return begin
  return constrained ? 'offer' : begin
}

/** "Enter the universe" starts it whatever the table says, unless the device can't run it. */
export function canEnter(tier: Tier): boolean {
  return tier !== 'none'
}

/** Tonight's sky (feature 009): it prints in like a place, but it is on the hill and no destination. */
export const SKY = '/sky'

/** The page of a wrong address marks itself (feature 011): the universe prints in there too, lost. */
export const lostHere = () => document.querySelector('[data-lost]') !== null

/** An address the universe can print in at: a place's own page, the map (rules 21, 22, 25, 26), the sky (K6, K8) or a wrong one. */
export function isArrivable(path: string, places: readonly string[]): boolean {
  return path === '/system' || path === SKY || places.includes(path) || lostHere()
}

/** The page was opened from a page of this site, which only a wrong link loads anew (D-092, N3). */
export const fromThisSite = (referrer: string, origin: string) => referrer.startsWith(`${origin}/`)
