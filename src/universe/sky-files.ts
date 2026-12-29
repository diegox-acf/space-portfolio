// The sky's files (feature 009, data-model.md › Sky files): asked for when somebody points at the way in,
// never before (FR-033). A press waits for them, and is forgotten when the visitor does something else.
import { createStore, type StoreApi } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { journeyStore } from '../state/journey-store.ts'
import { terminalStore } from '../state/terminal-store.ts'

export type SkyModule = typeof import('./sky/index.ts')

export interface SkyFiles {
  status: 'none' | 'loading' | 'ready' | 'failed'
  /** A press on the way in waits for them. */
  waiting: boolean
  module: SkyModule | null
}

/** Files that haven't arrived by then count as failed (a hung request would hold a press forever). */
const TIMEOUT = 15_000

/** The files, read and checked: a damaged star file fails here, before anything is drawn (K14). */
const fetchSky = async (): Promise<SkyModule> => {
  const sky = await import('./sky/index.ts')
  sky.prepareSky()
  return sky
}

export interface SkyFilesStore extends StoreApi<SkyFiles> {
  /** Somebody points at the way in. */
  want: () => void
  /** They pressed it: `go` runs once the files are there, or `fail` when they don't come. */
  press: (then: { go: () => void; fail: () => void }) => void
  forget: () => void
}

export function createSkyFiles(load: () => Promise<SkyModule> = fetchSky): SkyFilesStore {
  const store = createStore<SkyFiles>()(() => ({ status: 'none', waiting: false, module: null }))
  let then: { go: () => void; fail: () => void } | null = null
  let stopWaiting = () => {}
  /** Only the last request counts: one that hung is asked again. */
  let request = 0
  let deadline: ReturnType<typeof setTimeout> | undefined

  const settle = () => {
    stopWaiting()
    stopWaiting = () => {}
    const pressed = then
    then = null
    if (store.getState().waiting) store.setState({ waiting: false })
    return pressed
  }
  const forget = () => void settle()

  const failed = () => {
    clearTimeout(deadline)
    request++
    store.setState({ status: 'failed' })
    settle()?.fail()
  }
  const want = () => {
    const { status } = store.getState()
    if (status === 'loading' || status === 'ready') return
    store.setState({ status: 'loading' })
    const mine = ++request
    deadline = setTimeout(failed, TIMEOUT)
    load().then(
      (module) => {
        if (mine !== request) return
        clearTimeout(deadline)
        store.setState({ status: 'ready', module })
        settle()?.go()
      },
      () => {
        if (mine === request) failed()
      },
    )
  }

  /** Whatever else they do counts instead (spec › Edge Cases). */
  const watch = () => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') forget()
    }
    const stopJourney = journeyStore().subscribe(({ phase }) => {
      if (phase !== 'hero') forget()
    })
    const stopTerminal = terminalStore().subscribe(({ phase }) => {
      if (phase !== 'closed') forget()
    })
    window.addEventListener('scroll', forget, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      stopJourney()
      stopTerminal()
      window.removeEventListener('scroll', forget)
      window.removeEventListener('keydown', onKey)
    }
  }

  return Object.assign(store, {
    want,
    forget,
    press: (next: { go: () => void; fail: () => void }) => {
      if (store.getState().status === 'ready') return next.go()
      if (then) return
      then = next
      store.setState({ waiting: true })
      stopWaiting = watch()
      want()
    },
  })
}

let shared: SkyFilesStore | undefined
/** Kept for the whole visit. */
export const skyFiles = (): SkyFilesStore => (shared ??= createSkyFiles())
export const useSkyFiles = <T>(selector: (state: SkyFiles) => T): T =>
  useStore(skyFiles(), selector)

/** For tests: nothing has been asked for. */
export function resetSkyFiles(load?: () => Promise<SkyModule>): void {
  shared = createSkyFiles(load)
}
