import { createStore, type StoreApi } from 'zustand/vanilla'
import { useStore } from 'zustand'
import {
  readCamera,
  readHints,
  writeCamera,
  writeHint,
  writeLast,
  type CameraView,
} from './journey-storage.ts'

// The journey through the universe (data-model.md › Journey). A vanilla store, read outside React
// renders by the scenes and inside them by the HUD; its actions are its only writers (research R5).

export type { CameraView }
export type Scene = 'observatory' | 'system'
export type Phase =
  | 'hero'
  | 'warping'
  | 'printing'
  | 'flying'
  | 'approaching'
  | 'landing'
  | 'landed'
  | 'takingOff'
  | 'returning'
  | 'parked'
export type Warp = { direction: 'out' | 'back'; crossfade: boolean }

export interface JourneyState {
  scene: Scene
  phase: Phase
  warp: Warp | null
  camera: CameraView
  autopilot: { open: boolean; target: string | null }
  inRange: string | null
  last: string | null
  hinted: boolean
  launchedFromHero: boolean
  /** The flight, or its open card, resumes from here when it was parked (Terminal, a page). */
  parkedFrom: 'flying' | 'approaching' | 'landed' | null
  /** After a Continue flight reveal, the autopilot takes over to this destination. */
  continueTo: string | null
  /** The destination being landed on, or whose card is open; none in free flight. */
  at: string | null
  /** The last place asked for while something was still moving (FR-031). */
  wanted: string | null
  /** This visit began by an address, not on the hero (D-091). */
  printedIn: boolean
  /** The newest mission stops pulsing after the visit's first landing. */
  hasLanded: boolean
  /** Where focus goes after take-off: the menu's button when the landing began there. */
  returnFocus: 'flight' | 'autopilot'

  launch: (options?: { crossfade?: boolean }) => void
  /** Always a crossfade, never the warp (FR-032). */
  continueFlight: (last: string) => void
  swapped: () => void
  revealed: () => void
  returnToHero: (options?: { crossfade?: boolean }) => void
  /** Arriving at `/` while the flight was parked: the scenes swap while hidden, with no warp. */
  returnHidden: () => void
  park: () => void
  /** Back where it was; `closing` starts an open card's take-off in the same step. */
  unpark: (options?: { closing?: boolean }) => void
  enterRange: (id: string) => void
  leaveRange: () => void
  /** The autopilot is there: it lands by itself (D-089). */
  arrive: (id: string) => void
  fly: (id: string, from?: 'flight' | 'autopilot') => void
  land: (id: string) => void
  /** The card opens. */
  touchDown: () => void
  /** Closes the card, or calls a landing off; then flies to `next`, if any. */
  takeOff: (next?: string) => void
  /** Take-off has settled. */
  airborne: () => void
  want: (id: string | null) => void
  /**
   * Arriving by address: at a destination, or in free flight (a paused flight goes on as it was).
   * `first`: nothing of the universe has shown before in this visit.
   */
  printIn: (id: string | null, first?: boolean) => void
  printed: () => void
  takeControl: () => void
  setCamera: (view: CameraView) => void
  nextCamera: () => void
  toggleAutopilot: (open?: boolean) => void
  reset: () => void
}

export type JourneyStore = StoreApi<JourneyState>

const ORDER: readonly CameraView[] = ['top', 'chase', 'high']

/** How each view is named on the Camera button, in its note and its announcement (D-073). */
export const CAMERA_NAMES: Record<CameraView, string> = {
  top: 'top-down',
  chase: 'chase',
  high: 'high chase',
}
/** The visitor has the ship. */
export const inFlight = (phase: Phase) => phase === 'flying' || phase === 'approaching'
/** From the swoop to the end of take-off: the autopilot and the camera wait (D-097). */
export const atPlace = (phase: Phase) =>
  phase === 'landing' || phase === 'landed' || phase === 'takingOff'
const closed = { open: false, target: null }
/** Too far to fly to until feature 06 (FR-026). */
const FAR = '/dev/null'

export function createJourneyStore(): JourneyStore {
  return createStore<JourneyState>()((set, get) => {
    /** The first free flight on this device shows its help: the menu open, and the hint. */
    const firstFlight = () => {
      const { hinted } = get()
      if (!hinted) writeHint('flight')
      return { autopilot: { open: !hinted, target: null }, hinted: true }
    }
    /** Beside a destination, which is then the last one (also after a landing called off). */
    const beside = (id: string) => {
      writeLast(id)
      return { inRange: id, last: id }
    }
    const landedAt = (id: string) => {
      writeLast(id)
      return { phase: 'landed' as const, at: id, last: id, hasLanded: true }
    }
    return {
      scene: 'observatory',
      phase: 'hero',
      warp: null,
      camera: readCamera(),
      autopilot: closed,
      inRange: null,
      last: null,
      hinted: readHints().includes('flight'),
      launchedFromHero: false,
      parkedFrom: null,
      continueTo: null,
      at: null,
      wanted: null,
      printedIn: false,
      hasLanded: false,
      returnFocus: 'flight',

      launch: (options) => {
        if (get().phase !== 'hero') return
        set({
          phase: 'warping',
          warp: { direction: 'out', crossfade: options?.crossfade ?? false },
          launchedFromHero: true,
        })
      },

      continueFlight: (last) => {
        if (get().phase !== 'hero') return
        set({
          phase: 'warping',
          warp: { direction: 'out', crossfade: true },
          launchedFromHero: true,
          last,
          continueTo: last,
        })
      },

      swapped: () => {
        const { phase } = get()
        if (phase === 'warping') set({ scene: 'system' })
        else if (phase === 'returning') set({ scene: 'observatory' })
      },

      revealed: () => {
        const { phase, continueTo } = get()
        if (phase === 'returning') {
          set({ phase: 'hero', warp: null, scene: 'observatory' })
          return
        }
        if (phase !== 'warping') return
        if (continueTo) {
          set({
            phase: 'flying',
            warp: null,
            scene: 'system',
            autopilot: { open: false, target: continueTo },
            continueTo: null,
            returnFocus: 'flight',
          })
          return
        }
        set({ phase: 'flying', warp: null, scene: 'system', ...firstFlight() })
      },

      returnToHero: (options) => {
        if (!inFlight(get().phase)) return
        set({
          phase: 'returning',
          warp: { direction: 'back', crossfade: options?.crossfade ?? false },
          autopilot: closed,
          inRange: null,
          wanted: null,
        })
      },

      returnHidden: () => {
        if (get().phase !== 'parked') return
        set({
          phase: 'hero',
          scene: 'observatory',
          warp: null,
          autopilot: closed,
          inRange: null,
          parkedFrom: null,
          at: null,
          wanted: null,
        })
      },

      park: () => {
        const { phase, at } = get()
        if (inFlight(phase) || phase === 'landed')
          set({ phase: 'parked', parkedFrom: phase as 'flying' | 'approaching' | 'landed' })
        // On its way in or out: it comes back in free flight, beside the destination.
        else if (atPlace(phase) && at)
          set({ phase: 'parked', parkedFrom: 'approaching', at: null, wanted: null, ...beside(at) })
      },

      unpark: (options) => {
        const { phase, parkedFrom } = get()
        if (phase !== 'parked') return
        const closes = options?.closing && parkedFrom === 'landed'
        set({ phase: closes ? 'takingOff' : (parkedFrom ?? 'flying'), parkedFrom: null })
      },

      enterRange: (id) => {
        if (!inFlight(get().phase)) return
        set({ phase: 'approaching', ...beside(id) })
      },

      leaveRange: () => {
        if (get().phase !== 'approaching') return
        set({ phase: 'flying', inRange: null })
      },

      arrive: (id) => {
        if (!inFlight(get().phase) || id === FAR) return
        set({ phase: 'landing', at: id, inRange: null, autopilot: closed })
      },

      fly: (id, from = 'flight') => {
        if (!inFlight(get().phase)) return
        // data-model.md › Journey: fly(id) → flying; the range is counted again on arrival.
        set({
          phase: 'flying',
          inRange: null,
          autopilot: { open: false, target: id },
          returnFocus: from,
        })
      },

      land: (id) => {
        if (!inFlight(get().phase) || id === FAR) return
        set({ phase: 'landing', at: id, inRange: null, autopilot: closed, returnFocus: 'flight' })
      },

      touchDown: () => {
        const { phase, at } = get()
        if (phase === 'landing' && at) set({ ...landedAt(at), wanted: null })
      },

      takeOff: (next) => {
        const { phase } = get()
        if (phase !== 'landing' && phase !== 'landed') return
        set({ phase: 'takingOff', wanted: next ?? null })
      },

      airborne: () => {
        const { phase, at, wanted } = get()
        if (phase !== 'takingOff') return
        if (wanted)
          set({
            phase: 'flying',
            at: null,
            inRange: null,
            autopilot: { open: false, target: wanted },
            returnFocus: 'flight',
          })
        else if (at) set({ phase: 'approaching', at: null, ...beside(at), ...firstFlight() })
      },

      want: (id) => set({ wanted: id }),

      printIn: (id, first = false) => {
        const { phase, parkedFrom, inRange, autopilot, printedIn } = get()
        if ((phase !== 'hero' && phase !== 'parked') || id === FAR) return
        // Free flight again after a pause: its land prompt and its autopilot are still there.
        const resumes = id === null && parkedFrom !== null && parkedFrom !== 'landed'
        set({
          phase: 'printing',
          scene: 'system',
          warp: null,
          at: id,
          wanted: null,
          inRange: resumes ? inRange : null,
          autopilot: resumes ? autopilot : closed,
          parkedFrom: resumes ? parkedFrom : null,
          printedIn: printedIn || first,
          returnFocus: 'flight',
        })
      },

      printed: () => {
        const { phase, at, parkedFrom } = get()
        if (phase !== 'printing') return
        if (at) set(landedAt(at))
        else if (parkedFrom) set({ phase: parkedFrom, parkedFrom: null })
        else set({ phase: 'flying', ...firstFlight() })
      },

      takeControl: () => {
        const { autopilot } = get()
        if (autopilot.target !== null)
          set({ autopilot: { ...autopilot, target: null }, wanted: null })
      },

      setCamera: (view) => {
        if (atPlace(get().phase)) return
        writeCamera(view)
        set({ camera: view })
      },

      nextCamera: () => {
        const next = ORDER[(ORDER.indexOf(get().camera) + 1) % ORDER.length] ?? 'high'
        get().setCamera(next)
      },

      toggleAutopilot: (open) => {
        const { autopilot, phase } = get()
        if (atPlace(phase)) return
        set({ autopilot: { ...autopilot, open: open ?? !autopilot.open } })
      },

      reset: () =>
        set({
          scene: 'observatory',
          phase: 'hero',
          warp: null,
          autopilot: closed,
          inRange: null,
          launchedFromHero: false,
          parkedFrom: null,
          continueTo: null,
          at: null,
          wanted: null,
          returnFocus: 'flight',
        }),
    }
  })
}

let shared: JourneyStore | undefined

/** The visit's journey store (client only). */
export function journeyStore(): JourneyStore {
  return (shared ??= createJourneyStore())
}

/** For tests: start the next test with a fresh store. */
export function resetJourneyStore(): void {
  shared = undefined
}

/** React access to the shared store. */
export function useJourney<T>(selector: (state: JourneyState) => T): T {
  return useStore(journeyStore(), selector)
}
