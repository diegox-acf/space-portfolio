'use client'

// The route side of the journey (contracts/routes.md): what the address does while the universe
// runs. When the journey settles the address follows; when Back or Forward moves the address the
// journey follows. Everything is kept in refs: read by subscriptions, never during render.
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { reducedMotion } from '../plain/motion-preference.ts'
import {
  atPlace,
  inFlight,
  journeyStore,
  type JourneyState,
  type Warp,
} from '../state/journey-store.ts'
import { settle } from './logic/address.ts'
import { warpShared } from './warp/state.ts'

export interface Address {
  /** The Observatory button (rule 13): during a warp out it skips, then goes home after the reveal. */
  goHome: () => void
  /** The scenes swap behind the warp: at a launch the address becomes /system (rule 1). */
  onSwap: (direction: Warp['direction']) => void
  /** Free flight begins after a warp: runs the route work queued during it, and says if it did. */
  onRevealed: (state: JourneyState) => boolean
  push: (href: string) => void
  /**
   * Runs once the visitor is in free flight and the address has caught up: at once, or after an open
   * card (or a landing) has closed (rules 13 and 14).
   */
  whenFlying: (run: () => void) => void
}

export function useAddress(): Address {
  const pathname = usePathname()
  const router = useRouter()
  const routerRef = useRef(router)
  const path = useRef(pathname)
  /**
   * - `pendingHome`: the Observatory button (or Back) arrived during a warp out; go home after it.
   * - `skippedPush`: the address left `/` before the swap point; the push was skipped.
   * - `pushPending`: /system was pushed and hasn't committed yet.
   * - `homeRequested`: the Observatory button already asked the router, until the address changes.
   * - `backIsHero`: the history entry before this /system is the hero (launched from it, or
   *   returned to through Back); a link to /system makes it false, so the button pushes `/`.
   * - `popped`: the last address change came from Back or Forward.
   * - `moving`: the address the journey asked for, until the router gets there: one change at a time.
   * - `openedFromFlight`: the open card's entry was pushed from /system, which is right behind it.
   * - `queued`: what waits for free flight (`whenFlying`).
   */
  const route = useRef({
    pendingHome: false,
    skippedPush: false,
    pushPending: false,
    homeRequested: false,
    backIsHero: false,
    popped: false,
    moving: null as string | null,
    openedFromFlight: false,
    queued: null as (() => void) | null,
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
          state.wanted === previous.wanted
        )
          return
        // A reveal has its own rules (onRevealed); parked and returning, the address leads.
        if (previous.phase === 'warping') return
        if (state.phase === 'parked' || state.phase === 'returning') route.current.queued = null
        // The page is ready behind the card by the time it opens.
        if (state.phase === 'landing' && previous.phase !== 'landing' && state.at)
          routerRef.current.prefetch(state.at)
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
    if (phase === 'warping' && warp?.direction === 'out') {
      route.current.pendingHome = true
      warpShared.skip()
      // A launch's own push is still on its way (`leave` waits for it).
    } else if (inFlight(phase) && route.current.pushPending) leave()
    else whenFlying(leave)
  }, [leave, whenFlying])

  const onRevealed = useCallback(
    (state: JourneyState) => {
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
        if (path.current === '/' && !queued.pushPending) state.returnToHero({ crossfade: true })
        else if (queued.pushPending) queued.pendingHome = true
        else goHome()
        return true
      }
      if (path.current !== '/system' && path.current !== '/') {
        // Another page opened during the warp: park, as rule 16.
        state.park()
        return true
      }
      return false
    },
    [goHome],
  )

  // Back and Forward mark the next address change (`backIsHero` survives them).
  useEffect(() => {
    // A hash change (the skip link) also fires popstate without changing the page: not Back.
    const onPop = () => {
      if (location.pathname !== path.current) route.current.popped = true
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Under the warp's cover. Back before it: the push is skipped, the return plays.
  const onSwap = useCallback((direction: Warp['direction']) => {
    if (direction !== 'out') return
    const state = route.current
    if (path.current !== '/') {
      state.skippedPush = true
      return
    }
    state.pushPending = true
    state.backIsHero = true
    window.scrollTo(0, 0)
    routerRef.current.push('/system', { scroll: false })
  }, [])

  // The address leads while the System shows (rules 10, 16, 18, 19).
  useEffect(() => {
    const state = route.current
    const popped = state.popped
    state.popped = false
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
    if (journey.scene !== 'system') return
    if (ours) {
      // The journey may have moved on while the router was on its way.
      follow()
      return
    }
    if (pathname === '/') {
      if (journey.phase === 'parked') journey.returnHidden()
      // A card closes first (rule 10).
      else if (atPlace(journey.phase))
        whenFlying(() => journeyStore().getState().returnToHero({ crossfade: reducedMotion() }))
      else if (journey.phase === 'warping') state.pendingHome = true
      else journey.returnToHero({ crossfade: reducedMotion() })
    } else if (pathname === '/system') {
      if (journey.phase === 'parked') {
        // Reached by a link, the entry before this one isn't the hero.
        if (!popped) state.backIsHero = false
        journey.unpark({ closing: true })
      } else if (atPlace(journey.phase)) journey.takeOff()
      // Something may be waiting for the launch's push to arrive.
      else follow()
    } else if (pathname === journey.at && journey.parkedFrom === 'landed') {
      // Back to the open card (rule 18).
      journey.unpark()
    } else {
      journey.park()
    }
  }, [pathname, goHome, follow, whenFlying])

  const push = useCallback((href: string) => routerRef.current.push(href), [])
  return useMemo(
    () => ({ goHome, onSwap, onRevealed, push, whenFlying }),
    [goHome, onSwap, onRevealed, push, whenFlying],
  )
}
