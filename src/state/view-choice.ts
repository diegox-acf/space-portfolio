// The remembered view and this visit's state (data-model.md › View choice, › Visit state).
// Only "plain view" and "Enter the universe" write sp:view; nothing else is stored (FR-029).

export const VIEW_KEY = 'sp:view'

export type ViewChoice = 'plain' | 'universe'

// Blocked storage throws; the choice then lives here for the visit, with no error.
let memory: ViewChoice | null = null

const isChoice = (value: unknown): value is ViewChoice => value === 'plain' || value === 'universe'

export function readViewChoice(): ViewChoice | null {
  // A pick made this visit wins: storage can read but refuse the write (quota), and then holds the
  // older choice.
  if (memory) return memory
  try {
    const stored = localStorage.getItem(VIEW_KEY)
    return isChoice(stored) ? stored : null
  } catch {
    return null
  }
}

export function writeViewChoice(choice: ViewChoice): void {
  memory = choice
  try {
    localStorage.setItem(VIEW_KEY, choice)
  } catch {
    // Remembered for this visit only.
  }
}

/** For tests: forget the in-memory copy. */
export function resetViewChoiceMemory(): void {
  memory = null
}

export interface VisitState {
  /** The visitor picked "continue in plain view" (D-058). */
  plainThisVisit: boolean
  /** The universe failed during this visit; it won't start by itself again until a reload. */
  failedThisVisit: boolean
}

let current: VisitState = { plainThisVisit: false, failedThisVisit: false }

/** Memory only: lasts until a reload or a new tab. */
export const visit = {
  get: (): VisitState => ({ ...current }),
  markPlainThisVisit: () => void (current = { ...current, plainThisVisit: true }),
  markFailed: () => void (current = { ...current, failedThisVisit: true }),
  clearFailed: () => void (current = { ...current, failedThisVisit: false }),
  reset: () => void (current = { plainThisVisit: false, failedThisVisit: false }),
}
