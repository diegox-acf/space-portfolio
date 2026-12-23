// Runs after `next build` (pnpm build): fixes what the static export gets wrong (research R8)
// and writes each page's security policy (research R1, contracts/headers.md).
import { createHash } from 'node:crypto'
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join, sep } from 'node:path'
import { pageScripts } from './check-size.ts'
import { scriptElements, startTags } from './html-tags.ts'

export interface FinalizeResult {
  /** Prefetch files given their flat name. */
  renamed: number
  /** Paths deleted, relative to the export folder, with forward slashes. */
  removed: string[]
}

const posix = (path: string) => path.split(sep).join('/')

function entries(dir: string): string[] {
  return (readdirSync(dir, { recursive: true }) as string[]).map(posix).sort()
}

/**
 * Deletes the output of routes that are not pages:
 * - `_none`: the one entry a dynamic route returns when its content type is empty;
 * - `_not-found`: Next.js's copy of the 404 page (404.html is the one that is served).
 */
function removeEmptyRoutes(dir: string): string[] {
  const removed: string[] = []
  const isEmptyRoute = (path: string) => {
    const name = path.split('/').pop() ?? ''
    if (/^_none(\.html|\.txt)?$/.test(name)) return true
    return path === name && /^_not-found(\.html|\.txt)?$/.test(name)
  }
  for (const path of entries(dir)) {
    if (!isEmptyRoute(path)) continue
    if (removed.some((done) => path.startsWith(`${done}/`))) continue
    rmSync(join(dir, path), { recursive: true, force: true })
    removed.push(path)
  }
  return removed
}

/**
 * On Windows the export writes `about/__next.about/__PAGE__.txt` instead of
 * `about/__next.about.__PAGE__.txt`, so the browser's prefetch gets 404 errors.
 * Linux builds (CI, Vercel) already use the flat name, so they are unchanged.
 */
function fixPrefetchNames(dir: string): number {
  let renamed = 0
  for (const path of entries(dir)) {
    if (!path.endsWith('.txt')) continue
    const parts = path.split('/')
    const start = parts.findIndex((part) => part.startsWith('__next.'))
    if (start === -1 || start === parts.length - 1) continue
    renameSync(
      join(dir, ...parts),
      join(dir, ...parts.slice(0, start), parts.slice(start).join('.')),
    )
    removeEmptyFolders(join(dir, ...parts.slice(0, start + 1)))
    renamed++
  }
  return renamed
}

function removeEmptyFolders(folder: string): void {
  try {
    if (!statSync(folder).isDirectory()) return
  } catch {
    return
  }
  for (const name of readdirSync(folder)) removeEmptyFolders(join(folder, name))
  if (readdirSync(folder).length === 0) rmdirSync(folder)
}

export function finalizeExport(dir: string): FinalizeResult {
  const removed = removeEmptyRoutes(dir)
  const renamed = fixPrefetchNames(dir)
  return { renamed, removed }
}

// --- Page security policy (CSP) -------------------------------------------------------------
// Next.js writes inline scripts whose content differs on every page, and a static export has no
// server to send nonces. So each page gets a meta tag that allows its own inline scripts by hash.
// The header in vercel.json holds only what a meta tag can't set (frame-ancestors).

const POLICY_TAG = '<meta http-equiv="Content-Security-Policy"'

/** The text of every inline script in a page, in order. JSON-LD counts too. */
export function inlineScripts(html: string): string[] {
  return scriptElements(html)
    .filter((script) => !script.attributes.has('src'))
    .map((script) => script.body)
}

const hash = (text: string) =>
  `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`

/** The policy for a page whose inline scripts have these hashes (contracts/headers.md). */
function policy(hashes: string[]): string {
  return [
    "default-src 'self'",
    ['script-src', "'self'", ...hashes].join(' '),
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ')
}

/** The page with its policy tag right after the charset tag. Stops the build if it can't be. */
export function withPolicy(html: string, file: string): string {
  const metas = startTags(html, 'meta')
  if (
    metas.some(
      (meta) => meta.attributes.get('http-equiv')?.toLowerCase() === 'content-security-policy',
    )
  ) {
    throw new Error(`${file}: already has a policy tag`)
  }
  const charset = metas.find((meta) => meta.attributes.get('charset')?.toLowerCase() === 'utf-8')
  if (!charset) throw new Error(`${file}: no utf-8 charset tag, so the policy has no place`)
  const scripts = scriptElements(html)
  if (scripts.some((script) => script.start < charset.start)) {
    throw new Error(`${file}: a script comes before the charset tag, so the policy would miss it`)
  }
  const hashes = [...new Set(inlineScripts(html).map(hash))]
  return `${html.slice(0, charset.end)}${POLICY_TAG} content="${policy(hashes)}"/>${html.slice(charset.end)}`
}

/** Writes the policy into every HTML page of the export. Returns the number of pages. */
export function addPolicies(dir: string): number {
  const pages = entries(dir).filter((path) => path.endsWith('.html'))
  for (const page of pages) {
    const file = join(dir, page)
    writeFileSync(file, withPolicy(readFileSync(file, 'utf8'), page))
  }
  return pages.length
}

// --- Universe manifest (research R5, contracts/commands.md) ------------------------------------
// The loading ring counts the universe's bytes as they stream, so the build lists the files the
// universe import loads. Turbopack writes that list into the loader's chunk as
// `Promise.all(["static/chunks/a.js","static/chunks/b.js"].map(…))`; the universe entry's chunk is
// the one holding the marker string. Chunks the home page already loads on first paint (shared
// code such as the tokens) are not universe files: they are left out (FR-003, FR-021).

export const UNIVERSE_MARKER = 'sp:universe-entry'
const CHUNKS = '_next/static/chunks'
const NOT_FOUND =
  `Finalize: universe chunks not found (marker "${UNIVERSE_MARKER}"). ` +
  'The loading ring would have no real progress.'

export interface FileGroup {
  files: { path: string; bytes: number }[]
  /** Total raw bytes: streaming reads count decoded bytes. */
  bytes: number
}

/** The hero's files, plus the System scene's own chunks as a second group (feature 003, D-080). */
export interface UniverseManifest extends FileGroup {
  system: FileGroup
}

/** Every chunk list in a chunk's code: arrays made only of "static/chunks/…" strings. */
function chunkLists(code: string): string[][] {
  const lists: string[][] = []
  for (const match of code.matchAll(/\[((?:"static\/chunks\/[^"]+"\s*,?\s*)+)\]/g)) {
    lists.push([...(match[1] ?? '').matchAll(/"(static\/chunks\/[^"]+)"/g)].map((m) => m[1] ?? ''))
  }
  return lists
}

/** Script paths the home page loads on first paint, if the export has a home page. */
function homeScripts(dir: string): Set<string> {
  try {
    return new Set(pageScripts(readFileSync(join(dir, 'index.html'), 'utf8')))
  } catch (error) {
    // Only a missing home page means "nothing loads at first paint"; anything else is a bug.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return new Set()
    throw error
  }
}

/** The export's chunk code, by file name. Throws `notFound` if there is no chunk folder. */
function readChunks(dir: string, notFound: string): Map<string, string> {
  const root = join(dir, ...CHUNKS.split('/'))
  let names: string[]
  try {
    names = entries(root).filter((name) => name.endsWith('.js'))
  } catch {
    throw new Error(notFound)
  }
  return new Map(names.map((name) => [name, readFileSync(join(root, name), 'utf8')]))
}

/**
 * The chunks an import loads: every chunk list that includes a chunk holding `marker`, minus the
 * chunks in `skip`, with their raw sizes. Throws `notFound` if none can be found.
 */
function findGroup(
  dir: string,
  code: Map<string, string>,
  marker: string,
  notFound: string,
  skip: Set<string>,
): FileGroup {
  const entryChunks = [...code.keys()].filter((name) => code.get(name)?.includes(marker))
  if (entryChunks.length === 0) throw new Error(notFound)
  const wanted = new Set(entryChunks.map((name) => `static/chunks/${name}`))
  const listed = new Set<string>()
  for (const source of code.values()) {
    for (const list of chunkLists(source)) {
      if (list.some((chunk) => wanted.has(chunk))) list.forEach((chunk) => listed.add(chunk))
    }
  }
  if (![...wanted].every((chunk) => listed.has(chunk))) throw new Error(notFound)
  const files = [...listed]
    .filter((chunk) => !skip.has(`/_next/${chunk}`))
    .map((chunk) => {
      const path = `/_next/${chunk}`
      try {
        return { path, bytes: statSync(join(dir, '_next', ...chunk.split('/'))).size }
      } catch {
        throw new Error(`Finalize: the universe chunk ${path} is listed but not in the export`)
      }
    })
  return { files, bytes: files.reduce((sum, file) => sum + file.bytes, 0) }
}

/** The files the universe import loads, with their raw sizes. Throws if they can't be found. */
export function findUniverseFiles(dir: string): FileGroup {
  const code = readChunks(dir, NOT_FOUND)
  return findGroup(dir, code, UNIVERSE_MARKER, NOT_FOUND, homeScripts(dir))
}

// Feature 003 (D-080): the System scene is its own chunk, imported at idle once the hero is ready.
// Its group leaves out what the hero and the home page's first paint already load.
export const SYSTEM_MARKER = 'sp:system-entry'
const SYSTEM_NOT_FOUND =
  `Finalize: system chunks not found (marker "${SYSTEM_MARKER}"). ` +
  "The size check couldn't measure the whole world."

/** The files the System import loads beyond the hero's. Throws if they can't be found. */
export function findSystemFiles(dir: string, hero: FileGroup): FileGroup {
  const code = readChunks(dir, SYSTEM_NOT_FOUND)
  const skip = new Set([...homeScripts(dir), ...hero.files.map((file) => file.path)])
  return findGroup(dir, code, SYSTEM_MARKER, SYSTEM_NOT_FOUND, skip)
}

/** Writes universe/files.json into the export and returns it. */
export function writeUniverseManifest(dir: string): UniverseManifest {
  const hero = findUniverseFiles(dir)
  const manifest: UniverseManifest = { ...hero, system: findSystemFiles(dir, hero) }
  mkdirSync(join(dir, 'universe'), { recursive: true })
  writeFileSync(join(dir, 'universe', 'files.json'), JSON.stringify(manifest))
  return manifest
}

if (import.meta.main) {
  const { renamed, removed } = finalizeExport('out')
  const pages = addPolicies('out')
  const universe = writeUniverseManifest('out')
  console.log(
    `Export: ${renamed} prefetch files renamed, ${removed.length} empty routes removed, ` +
      `policy written into ${pages} pages, ${universe.files.length} universe files and ` +
      `${universe.system.files.length} system files listed`,
  )
}
