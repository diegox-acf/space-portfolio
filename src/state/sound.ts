// The sound choice (feature 010, data-model.md › Sound choice): `sp:muted` holds `yes`; no key, or
// anything else, means on (FR-002, FR-005). Storage can be blocked: the choice then lasts for the visit.
// And the port for what no store knows (contracts/moments.md › Rules). The universe and the terminal
// both import this; the sounds themselves are a file of their own (D-148).
import { useSyncExternalStore } from 'react'

export const MUTED_KEY = 'sp:muted'

/** `here`: chosen on this page just now, by a press or a key; only then may sound start (D-150). */
type Listener = (here?: boolean) => void
const listeners = new Set<Listener>()
const tell = (here: boolean) => {
  for (const listener of listeners) listener(here)
}
/** The choice made on this page, only where it can't be stored. */
let chosen: boolean | undefined
/** The sounds' file didn't arrive, or the browser refused. */
let gone = false
/** The first press has come: before it a browser lets no site be heard (D-165). */
let started = false

export function soundMuted(): boolean {
  if (chosen !== undefined) return chosen
  try {
    return window.localStorage.getItem(MUTED_KEY) === 'yes'
  } catch {
    return false
  }
}

export function choose(muted: boolean): void {
  try {
    if (muted) window.localStorage.setItem(MUTED_KEY, 'yes')
    else window.localStorage.removeItem(MUTED_KEY)
    chosen = undefined
  } catch {
    chosen = muted
  }
  tell(true)
}

/** False where the browser has no audio output, or once the sounds have failed: no button then. */
export const soundAvailable = () => !gone && typeof window.AudioContext === 'function'

export function soundGone(): void {
  gone = true
  tell(false)
}

export const soundStarted = () => started
export function soundStarts(): void {
  if (started) return
  started = true
  tell(false)
}

/** Another tab of the site chose; a null key means that everything was cleared. */
function elsewhere(event: StorageEvent) {
  if (event.key === null || event.key === MUTED_KEY) tell(false)
}

/** Calls `listener` when the choice changes, here or in another tab, and when sound begins or can't. */
export function onSound(listener: Listener): () => void {
  if (listeners.size === 0) window.addEventListener('storage', elsewhere)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', elsewhere)
  }
}

export const useMuted = () => useSyncExternalStore(onSound, soundMuted, () => false)
export const useSoundStarted = () => useSyncExternalStore(onSound, soundStarted, () => false)
export const useSoundAvailable = () => useSyncExternalStore(onSound, soundAvailable, () => false)

/** What reports itself. Two aren't sounds: `skip`, a warp was skipped; `arrived`, the landing page is here. */
export type Report =
  | 'press'
  | 'key'
  /** A text the void has eaten; then the hero's letters, the first of a round and the others. */
  | 'zip'
  | 'first'
  | 'letter'
  | 'asteroid'
  | 'crack'
  | 'skip'
  | 'arrived'

let ear: ((what: Report) => void) | null = null

/** Says that something happened. Costs a function call while nobody listens, and never throws. */
export function hear(what: Report): void {
  try {
    ear?.(what)
  } catch {
    // Without its sound, then: nothing on the site may depend on it (FR-015).
  }
}

export function listen(to: (what: Report) => void): () => void {
  ear = to
  return () => {
    if (ear === to) ear = null
  }
}

/** For tests: a new visit. */
export function resetSound(): void {
  chosen = undefined
  gone = started = false
  ear = null
}
