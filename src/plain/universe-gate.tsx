'use client'

// Starts, loads and stops the universe (FR-001, data-model.md › Start decision, › Universe status).
// Mounted once in the root layout, it:
// - runs the start decision once the page's own text has painted, at idle. With plain view
//   remembered it never loads the device check (FR-021); otherwise it imports that small chunk;
// - follows the mode store: checking → device tier, loading → the loader (real progress), off or
//   failed → abort the downloads and unmount the scene;
// - renders the universe layer over the home page's first screen (research R9);
// - on a place's own address, loads the universe behind the page, which can win until the print-in
//   (feature 004 research R9, contracts/routes.md › The page wins).
// Plain code reaches src/universe/ only through these dynamic imports (plan › Structure Decision).
import './history-moves.ts' // listens for Back and Forward before the router does
import { usePathname } from 'next/navigation'
import { useEffect, useState, type ComponentType } from 'react'
import {
  modeStore,
  syncHtml,
  useMode,
  type ModeState,
  type UniverseStatus,
} from '../state/mode-store.ts'
import { useJourney } from '../state/journey-store.ts'
import { decideStart, isArrivable } from '../state/start-decision.ts'
import { startTier, type Capability } from '../state/tier.ts'
import type { UniverseModule, UniverseProps } from '../state/universe-types.ts'
import { readViewChoice, visit } from '../state/view-choice.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import { reducedMotion } from './motion-preference.ts'

export type CheckCapability = () => Promise<Capability>
export type LoadScene = (options: {
  signal: AbortSignal
  onProgress: ModeState['setProgress']
  arriving: boolean
}) => Promise<UniverseModule>

const checkDevice: CheckCapability = () =>
  import('../universe/capability.ts').then((module) => module.checkCapability())

const loadScene: LoadScene = (options) =>
  import('../universe/loader.ts').then((module) => module.loadUniverse(options))

function whenIdle(run: () => void): () => void {
  // Safari has no requestIdleCallback; a zero timeout runs after the current task.
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(run)
    return () => window.cancelIdleCallback(id)
  }
  const id = setTimeout(run, 0)
  return () => clearTimeout(id)
}

const FIRST_TEXT = 'first-contentful-paint'

/**
 * Runs `run` once the page's text is on screen, then at idle (feature 002 FR-004: the name paints
 * before any universe file). An idle callback alone can fire before the first paint, and the second
 * animation frame starts once the first is drawn, which can be before it is on screen. So where the
 * browser reports its paints, that report decides; it is not waited for longer than one scene.
 */
function afterFirstPaint(run: () => void): () => void {
  let stopWaiting = () => {}
  let cancelIdle = () => {}
  const painted = () => {
    stopWaiting()
    cancelIdle = whenIdle(run)
  }
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      if (
        typeof PerformanceObserver === 'undefined' ||
        !PerformanceObserver.supportedEntryTypes?.includes('paint')
      ) {
        painted()
        return
      }
      const timer = setTimeout(painted, motion.duration.scene)
      const observer = new PerformanceObserver((list) => {
        if (list.getEntriesByName(FIRST_TEXT).length > 0) painted()
      })
      stopWaiting = () => {
        clearTimeout(timer)
        observer.disconnect()
      }
      // Buffered: the paint may already have been reported.
      observer.observe({ type: 'paint', buffered: true })
    })
  })
  return () => {
    cancelAnimationFrame(frame)
    stopWaiting()
    cancelIdle()
  }
}

// At T–00 the loading screen stamps and leaves before the hero shows (D-072); reduced motion has
// no stamp, so the hero shows at once.
const onFirstFrame = () => {
  const { arrival, firstFrame } = modeStore().getState()
  // An arrival has no loading screen: its page is there, and the print-in starts.
  firstFrame(arrival || reducedMotion() ? 0 : motion.duration.open)
}
const onFail = () => modeStore().getState().fail()

const NOWHERE: readonly string[] = []

/** Someone is reading: they scrolled, pressed or typed, or the browser restored a scrolled place. */
const touched = () => 'touched' in document.documentElement.dataset || window.scrollY > 0

/** The page wins an arrival by address when it is being read, or when loading takes too long. */
function usePageWins(pathname: string) {
  const path = useMode((state) => state.arrival?.path)
  const byAddress = useMode((state) => state.arrival?.by === 'address')
  const loading = useMode((state) => state.universe !== 'checking')
  // Another page was opened meanwhile, whoever asked for the arrival.
  useEffect(() => {
    if (path !== undefined && path !== pathname) modeStore().getState().giveUp()
  }, [path, pathname])
  useEffect(() => {
    if (!byAddress) return
    const check = () => {
      if (touched()) modeStore().getState().giveUp()
    }
    check()
    const watch = new MutationObserver(check)
    watch.observe(document.documentElement, { attributeFilter: ['data-touched'] })
    return () => watch.disconnect()
  }, [byAddress])
  useEffect(() => {
    if (!byAddress || !loading) return
    const timer = setTimeout(() => modeStore().getState().giveUp(), motion.arrival.deadline)
    return () => clearTimeout(timer)
  }, [byAddress, loading])
}

export function UniverseGate({
  places = NOWHERE,
  check = checkDevice,
  load = loadScene,
}: {
  /** The addresses of the System's places: a shared link to one arrives there. */
  places?: readonly string[]
  check?: CheckCapability
  load?: LoadScene
}) {
  const [Scene, setScene] = useState<ComponentType<UniverseProps> | null>(null)
  const tier = useMode((state) => state.tier)
  const universe = useMode((state) => state.universe)
  const scene = useJourney((state) => state.scene)
  const phase = useJourney((state) => state.phase)
  const area = useJourney((state) => state.area)
  const pathname = usePathname()
  const arriving = useMode((state) => state.arrival !== null)
  usePageWins(pathname)

  useEffect(() => {
    const store = modeStore()
    const stopSync = syncHtml(store, document.documentElement)
    let disposed = false
    let capability: Promise<Capability> | null = null
    let controller: AbortController | null = null

    // Only a finished check is kept: a file that failed to download is tried again next time, and
    // the failure is passed on (it is a failed download, not a device that can't run the universe).
    const deviceCheck = () =>
      (capability ??= check().catch((error: unknown) => {
        capability = null
        throw error
      }))

    const startLoading = () => {
      controller?.abort()
      const current = new AbortController()
      controller = current
      // A read that lands after an abort must not count toward the next loading session.
      const onProgress: ModeState['setProgress'] = (progress) => {
        if (!current.signal.aborted) store.getState().setProgress(progress)
      }
      const arriving = store.getState().arrival !== null
      load({ signal: current.signal, onProgress, arriving })
        .then((module) => {
          if (!current.signal.aborted && !disposed) setScene(() => module.Universe)
        })
        .catch(() => {
          // An abort is a switch to plain view; anything else is a failed download (FR-024).
          if (!current.signal.aborted && !disposed) store.getState().fail()
        })
    }

    const stopUniverse = () => {
      controller?.abort()
      controller = null
      setScene(null)
    }

    const follow = (universe: UniverseStatus) => {
      if (universe === 'checking') {
        void deviceCheck().then(
          (found) => {
            if (!disposed && store.getState().universe === 'checking')
              store.getState().checked(startTier(found))
          },
          () => {
            // The notice offers "try again", which checks again (FR-024).
            if (!disposed && store.getState().universe === 'checking') store.getState().fail()
          },
        )
      } else if (universe === 'loading') {
        startLoading()
      } else if (universe === 'off' || universe === 'failed') {
        stopUniverse()
      }
    }
    const unsubscribe = store.subscribe((state, previous) => {
      if (state.universe !== previous.universe) follow(state.universe)
    })
    // A re-run (Fast Refresh, new props) can find the universe already checking or loading.
    const now = store.getState().universe
    if (now === 'checking' || now === 'loading') follow(now)

    const decide = async () => {
      const remembered = readViewChoice()
      const input = {
        route: window.location.pathname,
        arrivable: isArrivable(window.location.pathname, places),
        quickWebGL2: 'WebGL2RenderingContext' in window,
        remembered,
        ...visit.get(),
      }
      const { getState } = store
      if (remembered === 'plain') {
        const result = decideStart({ ...input, tier: null, constrained: false })
        getState().stayPlain(result === 'offer')
        return
      }
      const found = await deviceCheck()
      if (disposed) return
      const tierFound = startTier(found)
      const result = decideStart({
        ...input,
        tier: tierFound,
        constrained: found.saveData || found.slow,
      })
      if (result === 'start') getState().start()
      else if (result === 'arrive' && !touched()) getState().arrive(input.route)
      else if (result === 'arrive') getState().stayPlain(true)
      else getState().stayPlain(result === 'offer')
    }

    // A failure in the decision (the device-check file didn't download) leaves the page plain, and
    // offers "Enter the universe" where WebGL2 exists: it checks again.
    const cancelStart = afterFirstPaint(() =>
      decide().catch(() => {
        if (!disposed) store.getState().stayPlain('WebGL2RenderingContext' in window)
      }),
    )
    return () => {
      disposed = true
      cancelStart()
      unsubscribe()
      controller?.abort()
      stopSync()
    }
  }, [check, load, places])

  if (!Scene || !tier || tier === 'none') return null
  // A hidden canvas has no size and never draws its first frame, so the scene mounts on the home
  // page; once it has drawn, it stays mounted (hidden) on other routes.
  // An arrival mounts it behind its page, invisible but with its real size.
  if (pathname !== '/' && universe !== 'ready' && !arriving) return null
  // The System shows wherever the flight is, until it parks (feature 003, flight-routes.md).
  // A warp always plays to its end where it started, even if the address changed meanwhile.
  const shown =
    pathname === '/' ||
    arriving ||
    phase === 'warping' ||
    phase === 'returning' ||
    (scene === 'system' && phase !== 'parked')
  return (
    // Hidden, not unmounted, on other routes: coming back doesn't reload it (research R9). Fixed
    // and full screen during a warp and in flight (flight-dom.md › Layers).
    <div
      className="universe-layer"
      aria-hidden="true"
      hidden={!shown}
      data-arriving={arriving ? '' : undefined}
      data-scene={arriving ? 'system' : scene}
      data-journey={phase}
      data-area={arriving ? undefined : area}
    >
      <Scene tier={tier} onFirstFrame={onFirstFrame} onFail={onFail} />
    </div>
  )
}
