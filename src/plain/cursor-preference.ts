// data-model.md › Cursor choice: `sp:cursor` holds `off`; no key, or anything else, means on (FR-011).
// Storage can be blocked: every access is guarded, and the choice then lasts for the visit.
export const CURSOR_KEY = 'sp:cursor'
/** The devices with a ship cursor: a mouse, a trackpad or a pen (FR-001). */
export const HAS_MOUSE = '(hover: hover) and (pointer: fine)'

const listeners = new Set<() => void>()
/** The choice made on this page, which counts even where nothing can be stored. */
let chosen: boolean | undefined

export function cursorOn(): boolean {
  if (chosen !== undefined) return chosen
  try {
    return window.localStorage.getItem(CURSOR_KEY) !== 'off'
  } catch {
    return true
  }
}

export function chooseCursor(on: boolean): void {
  chosen = on
  try {
    if (on) window.localStorage.removeItem(CURSOR_KEY)
    else window.localStorage.setItem(CURSOR_KEY, 'off')
  } catch {
    // Blocked storage: the choice still holds for the visit.
  }
  for (const listener of listeners) listener()
}

/** Calls `listener` when any switch on the page changes the choice. */
export function onCursorChoice(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** For tests: a new visit. */
export function resetCursorChoice(): void {
  chosen = undefined
}
