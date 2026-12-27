// What visitors feed the void (feature 006, data-model.md › Fed text; D-120). In memory only, and only
// until it is eaten: never stored, sent, logged or put in an address (FR-015).
import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'

export interface Meal {
  id: number
  text: string
}

export interface VoidState {
  meals: readonly Meal[]
  /**
   * Hands a text to the scene. Resolves once it is gone: true when it was eaten, false when a trip
   * away ended it. Null while there is no room for another.
   */
  feed: (text: string) => Promise<boolean> | null
  eaten: (id: number) => void
  clear: () => void
  /** "garbage-collected" is on the closed picture (S2). */
  named: boolean
  name: (on: boolean) => void
}

/** Texts being eaten at the same time (FR-013). */
export const MEALS = 3

export type VoidStore = StoreApi<VoidState>

export function createVoidStore(): VoidStore {
  let id = 0
  const waiting = new Map<number, (eaten: boolean) => void>()
  const tell = (meal: number, eaten: boolean) => {
    waiting.get(meal)?.(eaten)
    waiting.delete(meal)
  }
  return createStore<VoidState>()((set, get) => ({
    meals: [],
    feed: (text) => {
      if (get().meals.length >= MEALS) return null
      const meal = { id: ++id, text }
      const gone = new Promise<boolean>((resolve) => waiting.set(meal.id, resolve))
      set({ meals: [...get().meals, meal] })
      return gone
    },
    eaten: (meal) => {
      if (!waiting.has(meal)) return
      set({ meals: get().meals.filter((m) => m.id !== meal) })
      tell(meal, true)
    },
    named: false,
    name: (named) => set({ named }),
    clear: () => {
      if (get().meals.length === 0) return
      set({ meals: [] })
      for (const meal of [...waiting.keys()]) tell(meal, false)
    },
  }))
}

let shared: VoidStore | undefined

/** The visit's store (client only). */
export const voidStore = () => (shared ??= createVoidStore())

/** React access to the shared store. */
export function useVoid<T>(selector: (state: VoidState) => T): T {
  return useStore(voidStore(), selector)
}
