// What the 3D tells the visitor's pointer (feature 008, data-model.md › Pointer store). The universe
// writes here, the ship cursor (src/cursor/) reads, and neither knows the other.
import { createStore, type StoreApi } from 'zustand/vanilla'

/** A black hole that pulls the pointer's rocket, in client px. */
export interface Hole {
  x: number
  y: number
  reach: number
}
/** The rocket as it is drawn: its nose in client px, and its angle in degrees (0 points right). */
export interface Handover {
  x: number
  y: number
  angle: number
}

interface PointerFacts {
  /** The ship is in sight. */
  ship: boolean
  /** The reticle shows, so nothing else marks the mouse's place. */
  reticle: boolean
  /** A warp covers the page: everything is sky. */
  warp: boolean
  /** Changed in place, so it costs nothing per frame. */
  hole: Hole | null
  /** The pointer hands its rocket over to the launch; null when it isn't showing. */
  leave: () => Handover | null
  /** The rocket the warp is drawing. */
  lead: Handover | null
}

export interface PointerState extends PointerFacts {
  /** Heard only when something is new: the scenes call it in every frame. */
  tell: (facts: Partial<PointerFacts>) => void
  /** The page may have changed under a still mouse (a card, a prompt, a panel). */
  look: () => void
  /** The 3D stopped, for whatever reason: nothing of the flight stays on a plain page. */
  stop: () => void
}

export type PointerStore = StoreApi<PointerState>

export function createPointerStore(): PointerStore {
  return createStore<PointerState>()((set, get) => ({
    ship: false,
    reticle: false,
    warp: false,
    hole: null,
    leave: () => null,
    lead: null,
    tell: (facts) => {
      const now = get()
      for (const key in facts) {
        const name = key as keyof PointerFacts
        if (!Object.is(facts[name], now[name])) return set(facts)
      }
    },
    look: () => set({}),
    stop: () => get().tell({ ship: false, reticle: false, warp: false, hole: null, lead: null }),
  }))
}

let shared: PointerStore | undefined

/** The visit's store (client only). */
export const pointerStore = () => (shared ??= createPointerStore())
