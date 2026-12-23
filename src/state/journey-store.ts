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
export type Phase = 'hero' | 'warping' | 'flying' | 'approaching' | 'returning' | 'parked'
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
  /** The flight resumes from here when it was parked (Land, Terminal). */
  parkedFrom: 'flying' | 'approaching' | null
  /** After a Continue flight reveal, the autopilot takes over to this destination. */
  continueTo: string | null

  launch: (options?: { crossfade?: boolean }) => void
  /** Always a crossfade, never the warp (FR-032). */
  continueFlight: (last: string) => void
  swapped: () => void
  revealed: () => void
  returnToHero: (options?: { crossfade?: boolean }) => void
  /** Arriving at `/` while the flight was parked: the scenes swap while hidden, with no warp. */
  returnHidden: () => void
  park: () => void
  unpark: () => void
  enterRange: (id: string) => void
  leaveRange: () => void
  arrive: (id: string) => void
  fly: (id: string) => void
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
const inFlight = (phase: Phase) => phase === 'flying' || phase === 'approaching'
const closed = { open: false, target: null }

export function createJourneyStore(): JourneyStore {
  return createStore<JourneyState>()((set, get) => ({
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
      const { phase, hinted, continueTo } = get()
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
        })
        return
      }
      if (!hinted) writeHint('flight')
      set({
        phase: 'flying',
        warp: null,
        scene: 'system',
        autopilot: { open: !hinted, target: null },
        hinted: true,
      })
    },

    returnToHero: (options) => {
      if (!inFlight(get().phase)) return
      set({
        phase: 'returning',
        warp: { direction: 'back', crossfade: options?.crossfade ?? false },
        autopilot: closed,
        inRange: null,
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
      })
    },

    park: () => {
      const { phase } = get()
      if (phase !== 'flying' && phase !== 'approaching') return
      set({ phase: 'parked', parkedFrom: phase })
    },

    unpark: () => {
      const { phase, parkedFrom } = get()
      if (phase !== 'parked') return
      set({ phase: parkedFrom ?? 'flying', parkedFrom: null })
    },

    enterRange: (id) => {
      if (!inFlight(get().phase)) return
      writeLast(id)
      set({ phase: 'approaching', inRange: id, last: id })
    },

    leaveRange: () => {
      if (get().phase !== 'approaching') return
      set({ phase: 'flying', inRange: null })
    },

    arrive: (id) => {
      if (!inFlight(get().phase)) return
      writeLast(id)
      set({
        phase: 'approaching',
        inRange: id,
        last: id,
        autopilot: { ...get().autopilot, target: null },
      })
    },

    fly: (id) => {
      if (!inFlight(get().phase)) return
      // data-model.md › Journey: fly(id) → flying; the range is counted again on arrival.
      set({ phase: 'flying', inRange: null, autopilot: { open: false, target: id } })
    },

    takeControl: () => {
      const { autopilot } = get()
      if (autopilot.target !== null) set({ autopilot: { ...autopilot, target: null } })
    },

    setCamera: (view) => {
      writeCamera(view)
      set({ camera: view })
    },

    nextCamera: () => {
      const next = ORDER[(ORDER.indexOf(get().camera) + 1) % ORDER.length] ?? 'high'
      get().setCamera(next)
    },

    toggleAutopilot: (open) => {
      const { autopilot } = get()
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
      }),
  }))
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
