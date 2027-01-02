// Whether this device has found Planet 404 (feature 011, data-model.md › Found): `sp:found404` holds
// `1`; anything else reads as not found. Storage can be blocked: it then lasts for the visit.
import { useSyncExternalStore } from 'react'

export const FOUND_KEY = 'sp:found404'

const listeners = new Set<() => void>()
const tell = () => {
  for (const listener of listeners) listener()
}
/** Found on this page, only where it can't be stored. */
let here = false

export function isFound(): boolean {
  if (here) return true
  try {
    return window.localStorage.getItem(FOUND_KEY) === '1'
  } catch {
    return false
  }
}

/** Marks it as found; true only the first time. */
export function find(): boolean {
  if (isFound()) return false
  try {
    window.localStorage.setItem(FOUND_KEY, '1')
  } catch {
    here = true
  }
  tell()
  return true
}

/** Another tab of the site found it; a null key means that everything was cleared. */
function elsewhere(event: StorageEvent) {
  if (event.key === null || event.key === FOUND_KEY) tell()
}

export function onFound(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener('storage', elsewhere)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', elsewhere)
  }
}

export const useFound = () => useSyncExternalStore(onFound, isFound, () => false)

/** For tests: a new visit. */
export function resetFound(): void {
  here = false
}
