'use client'

// The route side of the journey (contracts/routes.md): what the address does while the universe
// runs. When the journey settles the address follows; when Back or Forward moves the address the
// journey follows. Everything is kept in refs: read by subscriptions, never during render.
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { reducedMotion } from '../plain/motion-preference.ts'
import { journeyStore, type JourneyState, type Warp } from '../state/journey-store.ts'
import { warpShared } from './warp/state.ts'

export interface Address {
  /** The Observatory button (rule 13): during a warp out it skips, then goes home after the reveal. */
  goHome: () => void
  /** The scenes swap behind the warp: at a launch the address becomes /system (rule 1). */
  onSwap: (direction: Warp['direction']) => void
  /** Free flight begins after a warp: runs the route work queued during it, and says if it did. */
  onRevealed: (state: JourneyState) => boolean
  push: (href: string) => void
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
   */
  const route = useRef({
    pendingHome: false,
    skippedPush: false,
    pushPending: false,
    homeRequested: false,
    backIsHero: false,
    popped: false,
  })
  useEffect(() => {
    path.current = pathname
  }, [pathname])
  useEffect(() => {
    routerRef.current = router
  }, [router])

  const goHome = useCallback(() => {
    const journey = journeyStore().getState()
    const state = route.current
    if (journey.phase === 'warping' && journey.warp?.direction === 'out') {
      state.pendingHome = true
      warpShared.skip()
      return
    }
    // Only from the flight, and once per address: a second press must not go back twice.
    if (journey.phase !== 'flying' && journey.phase !== 'approaching') return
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
      if (state.pendingHome && (now === 'flying' || now === 'approaching')) {
        state.pendingHome = false
        goHome()
        return
      }
    }
    const journey = journeyStore().getState()
    if (journey.scene !== 'system') return
    if (pathname === '/') {
      if (journey.phase === 'parked') journey.returnHidden()
      else if (journey.phase === 'warping') state.pendingHome = true
      else journey.returnToHero({ crossfade: reducedMotion() })
    } else if (pathname === '/system') {
      if (journey.phase === 'parked') {
        // Reached by a link, the entry before this one isn't the hero.
        if (!popped) state.backIsHero = false
        journey.unpark()
      }
    } else {
      journey.park()
    }
  }, [pathname, goHome])

  const push = useCallback((href: string) => routerRef.current.push(href), [])
  return useMemo(() => ({ goHome, onSwap, onRevealed, push }), [goHome, onSwap, onRevealed, push])
}
