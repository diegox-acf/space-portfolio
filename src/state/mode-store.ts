// The view and the universe's status (data-model.md › Universe status). A vanilla zustand store,
// so the frame driver and the loader can read it outside React; html attributes follow it.
import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import { dropTier, lessSharp, type Tier } from './tier.ts'
import { NO_PROGRESS, type LoadProgress } from './universe-types.ts'
import { visit, writeViewChoice, type ViewChoice } from './view-choice.ts'

export type UniverseStatus = 'off' | 'checking' | 'loading' | 'ready' | 'failed'

/** The universe loads for this page instead of the hero (data-model.md › Arrival). */
export interface Arrival {
  path: string
  /** Its own address was opened, or "Enter the universe" was pressed on it. */
  by: 'address' | 'button'
}

export interface ModeState {
  view: ViewChoice
  universe: UniverseStatus
  tier: Tier | null
  /** Pixels the universe draws for each point of the screen, at most (D-164). */
  sharpness: number
  /** Whether "Enter the universe" is shown; null until the start decision has run (FR-020). */
  canEnter: boolean | null
  /** The loader's progress (data-model.md › Loading progress); reset each time loading starts. */
  progress: LoadProgress
  /** The scene drew its first frame while still loading: T–00, the stamp is playing (D-072). */
  drawn: boolean
  /** Set until the print-in starts; `view` stays plain meanwhile, so the page can be read. */
  arrival: Arrival | null
  /** The sky couldn't be drawn (feature 009, K14); the rest of the universe still runs. */
  noSky: boolean
  /** The loader reports progress; ignored unless loading. */
  setProgress: (progress: LoadProgress) => void
  /** The start decision said "offer" or "unavailable": stay plain (data-model.md › Start decision). */
  stayPlain: (canEnter: boolean) => void
  /** off → checking: the start decision said "start". */
  start: () => void
  /** off → checking for a page's own address: the start decision said "arrive". */
  arrive: (path: string) => void
  /** The scene is ready and starts to print over the page (S4): the view is the universe's now. */
  printing: () => void
  /** The page wins, or the visitor stopped the arrival: → off, for now only. */
  giveUp: () => void
  /** checking → loading, or → off when the device can't run it. */
  checked: (tier: Tier, sharpness?: number) => void
  /**
   * The scene drew its first frame. With `wait` > 0 (the loading screen's stamp, D-072) the status
   * stays loading with `drawn` set, and becomes ready after `wait` ms; otherwise ready at once.
   */
  firstFrame: (wait?: number) => void
  /** loading or ready → failed. Never writes sp:view (FR-024). */
  fail: () => void
  /** failed → checking, clearing failedThisVisit; with a path, it arrives there. */
  tryAgain: (path?: string) => void
  /** The "plain view" link, from any status: → off, writes sp:view = plain. */
  pickPlain: () => void
  /** "continue in plain view": → off for this visit only (D-058). */
  continueInPlain: () => void
  /** "Enter the universe": writes sp:view = universe and starts it; with a path, it arrives there. */
  enter: (path?: string) => void
  /** PerformanceMonitor: one step lower and less sharp, never up. */
  dropTier: () => void
}

export type ModeStore = StoreApi<ModeState>

/** `initialView` is the head script's provisional `data-view`. */
export function createModeStore(initialView: ViewChoice): ModeStore {
  // The wait between the first frame and ready (D-072); any other change of status cancels it.
  let stamp: ReturnType<typeof setTimeout> | undefined
  const cancelStamp = () => {
    clearTimeout(stamp)
    stamp = undefined
  }
  /** How often this visit was too slow: a universe that starts again starts that much lower (D-164). */
  let slow = 0
  /** Where a press leads: the hero, or the place whose page stays until it prints in. */
  const heading = (path?: string): Pick<ModeState, 'view' | 'arrival'> =>
    path ? { view: 'plain', arrival: { path, by: 'button' } } : { view: 'universe', arrival: null }
  return createStore<ModeState>()((set, get) => ({
    view: initialView,
    universe: 'off',
    tier: null,
    sharpness: 1,
    canEnter: null,
    progress: NO_PROGRESS,
    drawn: false,
    arrival: null,
    noSky: false,

    setProgress: (progress) => {
      if (get().universe === 'loading') set({ progress })
    },
    stayPlain: (canEnter) => {
      if (get().universe === 'off') set({ view: 'plain', canEnter })
    },
    start: () => {
      if (get().universe !== 'off') return
      cancelStamp()
      set({ universe: 'checking', view: 'universe', progress: NO_PROGRESS, drawn: false })
    },
    arrive: (path) => {
      if (get().universe !== 'off') return
      cancelStamp()
      set({
        universe: 'checking',
        view: 'plain',
        progress: NO_PROGRESS,
        drawn: false,
        arrival: { path, by: 'address' },
      })
    },
    printing: () => {
      const { universe, arrival } = get()
      if (universe !== 'ready' || !arrival) return
      // Asked for with the button: remembered once it is really there, so stopping it changes nothing.
      if (arrival.by === 'button') writeViewChoice('universe')
      set({ view: 'universe', arrival: null })
    },
    giveUp: () => {
      const { arrival, universe } = get()
      if (!arrival) return
      cancelStamp()
      // Asked for with the button and already loaded: it stays loaded, ready for the next press.
      if (arrival.by === 'button' && universe === 'ready') {
        set({ view: 'universe', arrival: null })
        return
      }
      set({ universe: 'off', view: 'plain', canEnter: true, drawn: false, arrival: null })
    },
    checked: (tier, sharpness = 1) => {
      if (get().universe !== 'checking') return
      if (tier === 'none') {
        set({ universe: 'off', view: 'plain', tier, canEnter: false, arrival: null })
        return
      }
      for (let i = 0; i < slow; i++) [tier, sharpness] = [dropTier(tier), lessSharp(sharpness)]
      set({ universe: 'loading', tier, sharpness, canEnter: true })
    },
    firstFrame: (wait = 0) => {
      const { universe, drawn } = get()
      if (universe !== 'loading' || drawn) return
      if (wait <= 0) {
        set({ universe: 'ready' })
        return
      }
      set({ drawn: true })
      // A plain pick or a failure during the wait cancels it, and wins.
      cancelStamp()
      stamp = setTimeout(() => {
        stamp = undefined
        if (get().universe === 'loading' && get().drawn) set({ universe: 'ready', drawn: false })
      }, wait)
    },
    fail: () => {
      // From checking: the device-check file failed to download.
      const { universe } = get()
      if (universe !== 'checking' && universe !== 'loading' && universe !== 'ready') return
      cancelStamp()
      visit.markFailed()
      set({ universe: 'failed', view: 'plain', drawn: false, arrival: null })
    },
    tryAgain: (path) => {
      if (get().universe !== 'failed') return
      cancelStamp()
      visit.clearFailed()
      set({ universe: 'checking', progress: NO_PROGRESS, drawn: false, ...heading(path) })
    },
    pickPlain: () => {
      cancelStamp()
      writeViewChoice('plain')
      set({ universe: 'off', view: 'plain', drawn: false, arrival: null })
    },
    continueInPlain: () => {
      cancelStamp()
      visit.markPlainThisVisit()
      set({ universe: 'off', view: 'plain', drawn: false, arrival: null })
    },
    enter: (path) => {
      if (!path) writeViewChoice('universe')
      const { universe } = get()
      if (universe === 'failed') visit.clearFailed()
      if (universe === 'off' || universe === 'failed')
        set({ universe: 'checking', progress: NO_PROGRESS, drawn: false })
      set({ ...heading(path), noSky: false })
    },
    dropTier: () => {
      const { tier, sharpness } = get()
      if (!tier) return
      slow++
      set({ tier: dropTier(tier), sharpness: lessSharp(sharpness) })
    },
  }))
}

/** Keeps `data-view` and `data-universe` on `root` in step with the store. Returns a stop function. */
export function syncHtml(store: ModeStore, root: HTMLElement): () => void {
  const write = ({ view, universe }: ModeState) => {
    root.setAttribute('data-view', view)
    root.setAttribute('data-universe', universe)
  }
  write(store.getState())
  return store.subscribe(write)
}

// One store per page load, created on first use in the browser from the head script's
// provisional data-view.
let shared: ModeStore | undefined
let serverStore: ModeStore | undefined

export function modeStore(): ModeStore {
  // Prerendering has no <html> to read. The server store stays plain and never changes; the
  // client store starts with the same universe status, tier and progress, so hydration matches.
  if (typeof document === 'undefined') return (serverStore ??= createModeStore('plain'))
  shared ??= createModeStore(
    document.documentElement.getAttribute('data-view') === 'universe' ? 'universe' : 'plain',
  )
  return shared
}

/** For tests: start the next test with a fresh store. */
export function resetModeStore(): void {
  shared = undefined
}

/** React access to the shared store. */
export function useMode<T>(selector: (state: ModeState) => T): T {
  return useStore(modeStore(), selector)
}
