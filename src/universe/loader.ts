// Loads the universe with real progress (research R5, D-062): read every file listed in
// universe/files.json as it streams, counting bytes, then import() the entry, which the browser
// serves from its cache. Without a manifest (`pnpm dev`) the progress steps through milestones.
import type { LoadProgress, UniverseModule } from '../state/universe-types.ts'

export const MANIFEST_URL = '/universe/files.json'

/** out/universe/files.json, written by the finalize step (contracts/commands.md). */
export interface UniverseManifest {
  files: { path: string; bytes: number }[]
  /** Total raw bytes. */
  bytes: number
  /** The System's own files, which the hero doesn't need. */
  system?: { files: { path: string; bytes: number }[]; bytes: number }
}

export interface LoadOptions {
  signal: AbortSignal
  onProgress: (progress: LoadProgress) => void
  /** For a page's own place: the System's files too, for it shows first (feature 004, R9). */
  arriving?: boolean
  /** For tests. */
  fetchImpl?: typeof fetch
  /** For tests. */
  importScene?: () => Promise<UniverseModule>
}

const isFileGroup = (value: unknown): boolean => {
  const group = value as UniverseManifest
  return (
    typeof group === 'object' &&
    group !== null &&
    typeof group.bytes === 'number' &&
    Array.isArray(group.files) &&
    group.files.every((f) => typeof f.path === 'string' && typeof f.bytes === 'number')
  )
}
const isManifest = (value: unknown): value is UniverseManifest =>
  isFileGroup(value) &&
  ((value as UniverseManifest).system === undefined ||
    isFileGroup((value as UniverseManifest).system))

/** The manifest, or null when there is none (404: `pnpm dev`). Anything else wrong throws. */
async function readManifest(
  fetchImpl: typeof fetch,
  signal: AbortSignal,
): Promise<UniverseManifest | null> {
  const response = await fetchImpl(MANIFEST_URL, { signal })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Universe: ${MANIFEST_URL} answered ${response.status}`)
  const body: unknown = await response.json()
  if (!isManifest(body)) throw new Error(`Universe: ${MANIFEST_URL} is not a file list`)
  return body
}

/** Reads one file to the end, reporting each piece's decoded size. */
async function stream(
  fetchImpl: typeof fetch,
  path: string,
  signal: AbortSignal,
  onBytes: (count: number) => void,
): Promise<void> {
  const response = await fetchImpl(path, { signal })
  if (!response.ok) throw new Error(`Universe: ${path} answered ${response.status}`)
  if (!response.body) {
    onBytes((await response.arrayBuffer()).byteLength)
    return
  }
  const reader = response.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return
    onBytes(value.byteLength)
  }
}

export async function loadUniverse({
  signal,
  onProgress,
  arriving = false,
  fetchImpl = fetch,
  importScene = () => import('./universe.tsx'),
}: LoadOptions): Promise<UniverseModule> {
  const manifest = await readManifest(fetchImpl, signal)
  const extra = arriving ? manifest?.system : undefined
  const files = manifest ? [...manifest.files, ...(extra?.files ?? [])] : []
  let progress: LoadProgress = {
    manifest: manifest ? 'listed' : 'missing',
    bytesRead: 0,
    bytesTotal: manifest ? manifest.bytes + (extra?.bytes ?? 0) : 0,
    codeLoaded: false,
  }
  onProgress(progress)
  if (manifest) {
    // One failed file stops the others.
    const reads = new AbortController()
    const stopFiles = () => reads.abort()
    if (signal.aborted) reads.abort()
    signal.addEventListener('abort', stopFiles, { once: true })
    try {
      await Promise.all(
        files.map((file) =>
          stream(fetchImpl, file.path, reads.signal, (count) => {
            progress = { ...progress, bytesRead: progress.bytesRead + count }
            onProgress(progress)
          }),
        ),
      )
    } catch (error) {
      reads.abort()
      throw error
    } finally {
      signal.removeEventListener('abort', stopFiles)
    }
  }
  const scene = await importScene()
  // A switch to plain view while the import ran: drop the result, mount nothing.
  signal.throwIfAborted()
  onProgress({ ...progress, codeLoaded: true })
  return scene
}
