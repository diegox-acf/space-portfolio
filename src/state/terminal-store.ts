// Whether the terminal is open (data-model.md › Terminal state). Small, because it is in every
// page's first load: the console itself arrives on the first press (D-111). The host
// (plain/terminal-host.tsx) does what the steps ask for; the universe reads `paused`.
import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import { modeStore, type UniverseStatus } from './mode-store.ts'
import type { ViewChoice } from './view-choice.ts'
import { swapping } from '../ui/s3-swap.ts'

/** Where `open` would start from: in space or on a page to read, and the place they are at (`/` is the hill). */
export interface Here {
  space: boolean
  at: string | null
}

/** How the universe answers the terminal, while its scene is mounted (data-model.md › Port). */
export interface Port {
  /** The journey and the address are at rest. */
  ready: () => boolean
  /** Null when a page shows: `go` would say no. */
  here: () => Here | null
  /** Starts the trip to a page of the site; false when a page shows, which then opens it. */
  go: (path: string) => boolean
  /** Parks the flight and shows the plain map; false when not flying. */
  showMap: () => boolean
}

export interface TerminalState {
  phase: 'closed' | 'loading' | 'open' | 'closing'
  /** Everything behind waits (D-112). */
  paused: boolean
  /** The notice shows: the files didn't load, or the console crashed. */
  failed: boolean
  port: Port | null
  /** Our history step is the current one (data-model.md › History step). */
  stepped: boolean

  /** `>_`, or the shortcut. The last thing asked for wins. */
  toggle: () => void
  filesHere: () => void
  loadFailed: () => void
  /** `travel`: closed by `open`, so the pause lasts until the trip starts. */
  close: (options?: { travel?: boolean }) => void
  /** The history step is gone. */
  stepGone: () => void
  /** The console has powered off. */
  gone: () => void
  tripStarted: () => void
  /** Another page arrived: closed at once, and the step belongs to the past (O12). */
  left: () => void
  crashed: () => void
  dismiss: () => void
  setPort: (port: Port | null) => void
}

export type TerminalStore = StoreApi<TerminalState>

export interface OpenInput {
  /** At the home page: only there does the loading screen cover anything. */
  home: boolean
  view: ViewChoice
  universe: UniverseStatus
  /** The 3D loads behind a page that can be read. */
  arriving: boolean
  /** A poster swap (S3) is on. */
  swapping: boolean
  port: Port | null
}

/** data-model.md › May it open? A press while it may not is forgotten (O4). */
export function mayOpen({ home, view, universe, arriving, swapping, port }: OpenInput): boolean {
  if (swapping) return false
  const loadingScreen =
    home && view === 'universe' && !arriving && (universe === 'checking' || universe === 'loading')
  return !loadingScreen && (port?.ready() ?? true)
}

export function createTerminalStore(allowed: (port: Port | null) => boolean): TerminalStore {
  /** The files are kept for the whole visit. */
  let loaded = false
  /** Asked for again while the last step is still on its way out. */
  let again = false
  let travelling = false

  return createStore<TerminalState>()((set, get) => {
    const open = () => {
      again = false
      if (allowed(get().port)) set({ phase: 'open', paused: true, stepped: true })
      else if (get().phase === 'loading') set({ phase: 'closed' })
    }
    return {
      phase: 'closed',
      paused: false,
      failed: false,
      port: null,
      stepped: false,

      toggle: () => {
        const { phase, stepped, port } = get()
        if (travelling) return
        if (phase === 'open') get().close()
        else if (phase === 'loading') set({ phase: 'closed' })
        else if (stepped) again = !again
        else {
          set({ failed: false })
          if (loaded) open()
          else if (allowed(port)) set({ phase: 'loading' })
        }
      },
      filesHere: () => {
        loaded = true
        if (get().phase === 'loading') open()
      },
      loadFailed: () => {
        if (get().phase === 'loading') set({ phase: 'closed', failed: true })
      },
      close: ({ travel = false } = {}) => {
        if (get().phase !== 'open') return
        travelling = travel
        set({ phase: 'closing', paused: travel })
      },
      stepGone: () => {
        if (!get().stepped) return
        set({ stepped: false })
        if (again) open()
      },
      gone: () => {
        if (get().phase === 'closing') set({ phase: 'closed' })
      },
      tripStarted: () => {
        travelling = false
        set({ paused: false })
      },
      left: () => {
        again = travelling = false
        set({ phase: 'closed', paused: false, stepped: false, failed: false })
      },
      crashed: () => {
        again = travelling = false
        set({ phase: 'closed', paused: false, failed: true })
      },
      dismiss: () => set({ failed: false }),
      setPort: (port) => set({ port }),
    }
  })
}

let shared: TerminalStore | undefined

/** The visit's store (client only). */
export function terminalStore(): TerminalStore {
  return (shared ??= createTerminalStore((port) => {
    const { view, universe, arrival } = modeStore().getState()
    const home = window.location.pathname === '/'
    const arriving = arrival !== null
    return mayOpen({ home, view, universe, arriving, swapping: swapping(), port })
  }))
}

/** For tests: start the next test with a fresh store. */
export function resetTerminalStore(): void {
  shared = undefined
}

export function useTerminal<T>(selector: (state: TerminalState) => T): T {
  return useStore(terminalStore(), selector)
}
