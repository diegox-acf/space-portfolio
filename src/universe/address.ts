'use client'

// The route side of the journey (contracts/routes.md): what the address does while the universe
// runs. When the journey settles the address follows; when Back or Forward moves the address the
// journey follows. Everything is kept in refs: read by subscriptions, never during render.
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { cameByHistory } from '../plain/history-moves.ts'
import { reducedMotion } from '../plain/motion-preference.ts'
import {
  atPlace,
  inFlight,
  journeyStore,
  onTrip,
  type JourneyState,
  type Warp,
} from '../state/journey-store.ts'
import { modeStore } from '../state/mode-store.ts'
import { SKY } from '../state/start-decision.ts'
import { destinationPaths } from '../lib/destinations.ts'
import { PLANET_404 } from '../lib/planet-404.ts'
import { experiments, extras, projects } from '../../content/index.ts'
import { settle, skyHome, skyLed } from './logic/address.ts'
import { warpShared } from './warp/state.ts'

/** Where the ship can go by address. */
const PLACES = new Set(destinationPaths({ projects, experiments, extras }))

export interface Address {
  /** The Observatory button (rule 13): during a warp out it skips, then goes home after the reveal. */
  goHome: () => void
  /** The scenes swap behind the warp: at a launch the address becomes /system (rule 1). */
  onSwap: (direction: Warp['direction']) => void
  /**
   * Free flight begins after a warp: runs the route work queued during it, and says if it did.
   * `launched`: out of the hero; else after a trip between the areas, or S2 (feature 006, V5 to V8).
   */
  onRevealed: (state: JourneyState, launched: boolean) => boolean
  push: (href: string) => void
  /**
   * Runs once the visitor is in free flight and the address has caught up: at once, or after an open
   * card (or a landing) has closed (rules 13 and 14).
   */
  whenFlying: (run: () => void) => void
  /** The way in to tonight's sky was pressed, and its files are here (feature 009, K1). */
  enterSky: () => void
  /** From the flight, or an open card, home and into the sky (K11, K17). */
  flyToSky: () => void
  /** Back to the hill: "Diegox", the observatory or Esc (K2, K3). */
  leaveSky: () => void
  /** Its files didn't come: its page says so (K14). */
  skyFailed: () => void
  /** The address is where the journey wants it, and nothing waits (feature 005, O4). */
  settled: () => boolean
}

export function useAddress(): Address {
  const pathname = usePathname()
  const router = useRouter()
  const routerRef = useRef(router)
  const path = useRef(pathname)
  /**
   * - `pendingHome`: the Observatory button (or Back) arrived during a warp out; go home after it.
   * - `pendingPark`: another page opened during a trip or S2; the flight parks after it.
   * - `skippedPush`: the address left `/` before the swap point; the push was skipped.
   * - `pushPending`: /system was pushed and hasn't committed yet.
   * - `homeRequested`: the Observatory button already asked the router, until the address changes.
   * - `backIsHero`: the history entry before this /system is the hero (launched from it, or
   *   returned to through Back); a link to /system makes it false, so the button pushes `/`.
   * - `moving`: the address the journey asked for, until the router gets there: one change at a time.
   * - `openedFromFlight`: the open card's entry was pushed from /system, which is right behind it.
   * - `queued`: what waits for free flight (`whenFlying`).
   * - `skyOnHero`: `/sky` was pushed from the hero, which is right behind it.
   * - `toSky`: `/sky` was pushed for a trip that ends there; any other push of it is a page.
   * - `wrongAt`: the wrong address the flight printed in at (feature 011); it stays until the ship is
   *   on its way home.
   * - `pendingHill`: the way back was asked for before `/sky` had arrived.
   */
  const route = useRef({
    pendingHome: false,
    pendingPark: false,
    skippedPush: false,
    pushPending: false,
    homeRequested: false,
    backIsHero: false,
    moving: null as string | null,
    openedFromFlight: false,
    queued: null as (() => void) | null,
    skyOnHero: false,
    toSky: false,
    pendingHill: false,
    wrongAt: null as string | null,
  })
  useEffect(() => {
    path.current = pathname
  }, [pathname])
  useEffect(() => {
    routerRef.current = router
  }, [router])

  /** The address follows the journey, one change at a time (rules 3 to 7); then what was queued. */
  const follow = useCallback(() => {
    const journey = journeyStore().getState()
    const state = route.current
    if (journey.scene !== 'system' || state.moving !== null || state.pushPending) return
    const change = settle({
      phase: journey.phase,
      at: journey.at,
      path: path.current,
      wanted: journey.wanted ?? journey.autopilot.target,
      openedFromFlight: state.openedFromFlight,
      // Something waits for the flight's own address, such as the terminal's map: no longer lost.
      outside: state.queued ? null : journey.outside,
      wrong: path.current === state.wrongAt,
    })
    if (change === 'push' && journey.at) {
      state.openedFromFlight = path.current === '/system'
      state.moving = journey.at
      routerRef.current.push(journey.at, { scroll: false })
    } else if (change === 'back') {
      state.moving = '/system'
      routerRef.current.back()
    } else if (change === 'replace') {
      // What is behind this entry now is a card, or a page: not the hero.
      state.backIsHero = false
      state.moving = '/system'
      routerRef.current.replace('/system', { scroll: false })
    } else if (state.queued && inFlight(journey.phase)) {
      const run = state.queued
      state.queued = null
      run()
    }
  }, [])

  const whenFlying = useCallback(
    (run: () => void) => {
      const journey = journeyStore().getState()
      if (!inFlight(journey.phase) && !atPlace(journey.phase)) return
      route.current.queued = run
      // On the way to the next mission the address is still the last card's: that flight ends, so
      // the address can settle on /system first.
      if (atPlace(journey.phase)) {
        journey.want(null)
        journey.takeOff()
      } else {
        if (path.current !== '/system') journey.takeControl()
        follow()
      }
    },
    [follow],
  )

  useEffect(
    () =>
      journeyStore().subscribe((state, previous) => {
        const { target } = state.autopilot
        if (
          state.phase === previous.phase &&
          // Steering away on the way to the next mission: the address settles too (rule 12).
          target === previous.autopilot.target &&
          state.wanted === previous.wanted &&
          // Lost, and back inside the edge by hand.
          state.outside === previous.outside
        )
          return
        // A reveal has its own rules (onRevealed), and so has a print-in; parked and returning, the
        // address leads.
        if (
          previous.phase === 'warping' ||
          previous.phase === 'printing' ||
          previous.phase === 'trapped'
        )
          return
        if (state.phase === 'parked' || state.phase === 'returning') route.current.queued = null
        // The page is ready behind the card by the time it opens.
        const lands = state.phase === 'landing' && previous.phase !== 'landing'
        if (lands && state.at && state.at !== PLANET_404) routerRef.current.prefetch(state.at)
        follow()
      }),
    [follow],
  )

  /** From free flight to the hero, once per address: a second press must not go back twice. */
  const leave = useCallback(() => {
    const journey = journeyStore().getState()
    const state = route.current
    if (!inFlight(journey.phase)) return
    // The /system push hasn't committed yet: Back now would leave past the hero. Wait for it.
    if (state.pushPending) {
      state.pendingHome = true
      return
    }
    if (state.homeRequested) return
    state.homeRequested = true
    if (journey.launchedFromHero && state.backIsHero) routerRef.current.back()
    else routerRef.current.push('/')
  }, [])

  const goHome = useCallback(() => {
    const { phase, warp } = journeyStore().getState()
    if ((phase === 'warping' && warp?.direction !== 'back') || phase === 'trapped') {
      route.current.pendingHome = true
      if (phase === 'warping') warpShared.skip()
      // A launch's own push is still on its way (`leave` waits for it).
    } else if (inFlight(phase) && route.current.pushPending) leave()
    else whenFlying(leave)
  }, [leave, whenFlying])

  const onRevealed = useCallback(
    (state: JourneyState, launched: boolean) => {
      const queued = route.current
      if (queued.skippedPush) {
        // Back before the push: the visitor ends on the hero.
        queued.skippedPush = false
        queued.pendingHome = false
        routerRef.current.push('/')
        return true
      }
      if (queued.pendingHome) {
        queued.pendingHome = false
        const inTheSky = path.current === SKY
        if ((inTheSky || path.current === '/') && !queued.pushPending)
          state.returnToHero({ crossfade: true, to: inTheSky ? 'sky' : 'hero' })
        else if (queued.pushPending) queued.pendingHome = true
        else goHome()
        return true
      }
      if (!launched) {
        const parks = queued.pendingPark
        queued.pendingPark = false
        if (parks) state.park()
        // On the way to a place the address waits (rule 12); else it settles on the flight.
        else follow()
        return parks
      }
      // Launched from the sky, and its own push is still on its way.
      const leaves = path.current === '/' || (path.current === SKY && queued.pushPending)
      if (path.current !== '/system' && !leaves) {
        // Another page opened during the warp: park, as rule 16.
        state.park()
        return true
      }
      return false
    },
    [follow, goHome],
  )

  // Under the warp's cover. Back before it: the push is skipped, the return plays.
  const onSwap = useCallback((direction: Warp['direction']) => {
    if (direction !== 'out') return
    const state = route.current
    // From the sky too: "Continue flight" by the terminal.
    if (path.current !== '/' && path.current !== '/sky') {
      state.skippedPush = true
      return
    }
    state.pushPending = true
    state.backIsHero = path.current === '/'
    window.scrollTo(0, 0)
    routerRef.current.push('/system', { scroll: false })
  }, [])

  /** Back or Forward to a place (rules 8 and 11): whatever moves now ends, and the ship goes there. */
  const travel = useCallback((id: string) => {
    const journey = journeyStore().getState()
    // What is behind a page reached this way is unknown: leaving it replaces it (rule 5).
    route.current.openedFromFlight = false
    if (journey.phase === 'takingOff') journey.want(id)
    else if (atPlace(journey.phase)) {
      if (journey.at !== id) journey.takeOff(id)
    } else if (journey.autopilot.target !== id) journey.fly(id)
  }, [])

  const flyToSky = useCallback(
    () =>
      whenFlying(() => {
        const state = route.current
        if (state.homeRequested) return
        state.homeRequested = state.toSky = true
        // The flight is behind it.
        state.skyOnHero = false
        routerRef.current.push(SKY, { scroll: false })
      }),
    [whenFlying],
  )

  const enterSky = useCallback(() => {
    // The page may have changed while the files came.
    if (path.current !== '/' || journeyStore().getState().phase !== 'hero') return
    window.scrollTo(0, 0)
    journeyStore().getState().turnIn()
  }, [])
  const leaveSky = useCallback(() => {
    const { phase, turn, turnBack } = journeyStore().getState()
    const state = route.current
    if (state.homeRequested) return
    const step = skyHome({
      phase,
      turn,
      path: path.current,
      onHero: state.skyOnHero,
      waiting: state.moving !== null,
    })
    if (step === 'turn') turnBack()
    else if (step === 'wait') state.pendingHill = true
    else if (step !== 'none') {
      state.homeRequested = true
      if (step === 'back') routerRef.current.back()
      else routerRef.current.push('/', { scroll: false })
    }
  }, [])
  const skyFailed = useCallback(() => {
    modeStore().setState({ noSky: true })
    if (path.current === '/') routerRef.current.push('/sky')
  }, [])
  // K1: arrived in the sky, the address follows.
  useEffect(
    () =>
      journeyStore().subscribe((state, previous) => {
        if (state.phase !== 'sky' || previous.phase !== 'turning') return
        const now = route.current
        if (path.current !== '/' || now.moving !== null) return
        now.skyOnHero = true
        now.moving = '/sky'
        routerRef.current.push('/sky', { scroll: false })
      }),
    [],
  )

  // The address leads while the System shows (rules 8 to 11, 16, 18, 19).
  const lead = useCallback(
    (to: string, popped: boolean) => {
      const state = route.current
      const journey = journeyStore().getState()
      // Where the return ends, if this address is on the hill (rule 10; K11 and K20). A link to the sky
      // is a page, and so is Back to it over one.
      const sky = to === SKY && journey.phase !== 'parked' && (popped || state.toSky)
      const home = sky ? 'sky' : to === '/' ? 'hero' : null
      if (to === SKY) state.toSky = false
      // Only the last address counts (rule 11); a launch's own push takes nothing back.
      if (popped || to !== '/system') state.queued = null
      // Between the areas, or in the black hole: the journey hears of it now, and the rest waits for
      // the reveal (feature 006, V5 to V8).
      if (onTrip(journey) || journey.phase === 'trapped') {
        const place = popped && PLACES.has(to)
        state.pendingHome = home !== null
        state.pendingPark = !home && to !== '/system' && !place
        if (place) travel(to)
        else if (popped) journey.takeControl()
        if (home) warpShared.skip()
      } else if (home) {
        const crossfade = reducedMotion()
        if (journey.phase === 'parked') journey.returnHidden()
        // A card closes first (rule 10).
        else if (atPlace(journey.phase))
          whenFlying(() => journeyStore().getState().returnToHero({ crossfade, to: home }))
        else if (journey.phase === 'warping') state.pendingHome = true
        else journey.returnToHero({ crossfade, to: home })
      } else if (to === '/system') {
        if (journey.phase === 'parked') {
          // Reached by a link, the entry before this one isn't the hero.
          if (!popped) state.backIsHero = false
          // Back to Planet 404's card, which has this address too, opens it as it was.
          journey.unpark({ closing: !(popped && journey.at === PLANET_404) })
        } else if (atPlace(journey.phase)) {
          // Also when it was on its way to another place.
          journey.want(null)
          journey.takeOff()
        } else {
          // Back from a flight to a place: it ends here. A launch's own push ends nothing.
          if (popped) journey.takeControl()
          follow()
        }
      } else if (journey.phase === 'parked') {
        // Back to the open card (rule 18); a link shows the plain page (rule 28).
        if (popped && to === journey.at && journey.parkedFrom === 'landed') journey.unpark()
      } else if (popped && PLACES.has(to)) travel(to)
      else journey.park()
    },
    [follow, travel, whenFlying],
  )
  useEffect(() => {
    const state = route.current
    const popped = cameByHistory(pathname)
    state.homeRequested = false
    if (pathname === '/system' && state.pushPending) {
      state.pushPending = false
      const now = journeyStore().getState().phase
      if (state.pendingHome && inFlight(now)) {
        state.pendingHome = false
        goHome()
        return
      }
    }
    const ours = state.moving === pathname
    state.moving = null
    const journey = journeyStore().getState()
    const { scene, phase } = journey
    // Another address on the way home to the sky: it isn't wanted any more (K15).
    if (pathname !== SKY) journey.hillOnly()
    if (scene === 'observatory') {
      // A link to it doesn't have the hero behind it, as far as anyone knows.
      if (pathname === '/sky' && !ours && !popped) state.skyOnHero = false
      const step = skyLed(journey, pathname, popped)
      const leaves = state.pendingHill
      state.pendingHill = false
      if (step === 'out') journey.turnBack()
      else if (step === 'in') journey.turnIn()
      else if (step === 'leave') journey.leaveSky()
      else if (leaves) leaveSky()
    }
    // A print-in plays to its end first; then the address leads again.
    if (scene !== 'system' || phase === 'printing') return
    // The journey may have moved on while the router was on its way.
    if (ours) follow()
    else lead(pathname, popped)
  }, [pathname, goHome, follow, lead, leaveSky])
  useEffect(
    () =>
      journeyStore().subscribe((state, previous) => {
        if (state.phase === 'printing' && previous.phase !== 'printing') {
          // This page wasn't opened from the flight, whatever was before (rule 5); only a paused
          // flight that goes on still knows what is behind it.
          route.current.openedFromFlight = false
          const lost = state.outside === 'lost' && state.parkedFrom === null
          route.current.wrongAt = lost ? path.current : null
          if (previous.phase !== 'parked' || state.at || lost) route.current.backIsHero = false
        }
        // Back or another page while the sky printed in (K15).
        if (previous.phase === 'printing' && state.phase === 'sky' && path.current !== SKY) {
          if (path.current === '/') state.turnBack()
          else state.leaveSky()
          return
        }
        if (previous.phase !== 'printing' || (state.phase !== 'landed' && state.phase !== 'flying'))
          return
        const printedAt = state.at ?? route.current.wrongAt ?? '/system'
        if (path.current !== printedAt) lead(path.current, true)
      }),
    [lead],
  )

  const push = useCallback((href: string) => routerRef.current.push(href), [])
  const settled = useCallback(() => {
    const { moving, pushPending, pendingHome, pendingPark, homeRequested, queued } = route.current
    const waits =
      pushPending || pendingHome || pendingPark || homeRequested || route.current.pendingHill
    return moving === null && !waits && queued === null
  }, [])
  return useMemo(
    () => ({
      goHome,
      onSwap,
      onRevealed,
      push,
      whenFlying,
      settled,
      enterSky,
      flyToSky,
      leaveSky,
      skyFailed,
    }),
    [
      goHome,
      onSwap,
      onRevealed,
      push,
      whenFlying,
      settled,
      enterSky,
      flyToSky,
      leaveSky,
      skyFailed,
    ],
  )
}
