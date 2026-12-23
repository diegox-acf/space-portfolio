// What the flight remembers on this device (data-model.md › Stored on the device). Blocked storage
// throws; the value then lives in memory for the visit, with no error, like sp:view.

export const CAMERA_KEY = 'sp:camera'
export const LAST_KEY = 'sp:last'
export const HINTS_KEY = 'sp:hints'

export type CameraView = 'top' | 'chase' | 'high'

const VIEWS: readonly CameraView[] = ['top', 'chase', 'high']
const isView = (value: unknown): value is CameraView => VIEWS.includes(value as CameraView)

let camera: CameraView | null = null
let last: string | null | undefined
let hints: string[] | null = null

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // Remembered for this visit only.
  }
}

/** The remembered camera view; the high chase when nothing valid is stored (D-073). */
export function readCamera(): CameraView {
  if (camera) return camera
  const stored = read(CAMERA_KEY)
  return isView(stored) ? stored : 'high'
}

export function writeCamera(view: CameraView): void {
  camera = view
  write(CAMERA_KEY, view)
}

/** The last destination reached, if it is still one of `paths`; a stale one is removed (FR-032). */
export function readLast(paths: readonly string[]): string | null {
  const value = last !== undefined ? last : read(LAST_KEY)
  if (value === null) return null
  if (paths.includes(value)) return value
  last = null
  write(LAST_KEY, null)
  return null
}

export function writeLast(path: string): void {
  last = path
  write(LAST_KEY, path)
}

/** The hint ids already shown; anything but a JSON list of strings reads as none. */
export function readHints(): string[] {
  if (hints) return [...hints]
  try {
    const parsed: unknown = JSON.parse(read(HINTS_KEY) ?? '[]')
    return Array.isArray(parsed) && parsed.every((id) => typeof id === 'string') ? parsed : []
  } catch {
    return []
  }
}

export function writeHint(id: string): void {
  const next = readHints()
  if (!next.includes(id)) next.push(id)
  hints = next
  write(HINTS_KEY, JSON.stringify(next))
}

/** For tests: forget the in-memory copies. */
export function resetJourneyStorageMemory(): void {
  camera = null
  last = undefined
  hints = null
}
