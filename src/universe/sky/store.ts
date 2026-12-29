// What the sky's controls and words need to know of the picture (feature 009). For this visit only: the
// place stays in this variable (FR-025).
import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import type { Tonight } from '../../sky/tonight.ts'

export type Lines = 'figures' | 'skills' | 'none'

export interface SkyState {
  /** What is up, for the place and the moment on the screen; null until the sky first opens. */
  tonight: Tonight | null
  /** One value, so both kinds of lines can't be on (data-model.md › View). */
  lines: Lines
  /** "Facing south, looking halfway up" */
  facing: string
}

let shared: StoreApi<SkyState> | undefined
export const skyStore = (): StoreApi<SkyState> =>
  (shared ??= createStore<SkyState>()(() => ({ tonight: null, lines: 'figures', facing: '' })))
export const useSky = <T>(selector: (state: SkyState) => T): T => useStore(skyStore(), selector)
