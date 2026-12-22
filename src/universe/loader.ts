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
}

export interface LoadOptions {
  signal: AbortSignal
  onProgress: (progress: LoadProgress) => void
  /** For tests. */
  fetchImpl?: typeof fetch
  /** For tests. */
  importScene?: () => Promise<UniverseModule>
}

const isManifest = (value: unknown): value is UniverseManifest => {
  const m = value as UniverseManifest
  return (
    typeof m === 'object' &&
    m !== null &&
    typeof m.bytes === 'number' &&
    Array.isArray(m.files) &&
    m.files.every((f) => typeof f.path === 'string' && typeof f.bytes === 'number')
  )
}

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
  fetchImpl = fetch,
  importScene = () => import('./universe.tsx'),
}: LoadOptions): Promise<UniverseModule> {
  const manifest = await readManifest(fetchImpl, signal)
  let progress: LoadProgress = {
    manifest: manifest ? 'listed' : 'missing',
    bytesRead: 0,
    bytesTotal: manifest ? manifest.bytes : 0,
    codeLoaded: false,
  }
  onProgress(progress)
  if (manifest) {
    // One failed file stops the others.
    const files = new AbortController()
    const stopFiles = () => files.abort()
    if (signal.aborted) files.abort()
    signal.addEventListener('abort', stopFiles, { once: true })
    try {
      await Promise.all(
        manifest.files.map((file) =>
          stream(fetchImpl, file.path, files.signal, (count) => {
            progress = { ...progress, bytesRead: progress.bytesRead + count }
            onProgress(progress)
          }),
        ),
      )
    } catch (error) {
      files.abort()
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
