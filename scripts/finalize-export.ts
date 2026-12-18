// Runs after `next build` (pnpm build): fixes what the static export gets wrong (research R8).
// The page security policy (CSP) is added here in T069.
import { readdirSync, renameSync, rmSync, rmdirSync, statSync } from 'node:fs'
import { join, sep } from 'node:path'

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

if (import.meta.main) {
  const { renamed, removed } = finalizeExport('out')
  console.log(`Export: ${renamed} prefetch files renamed, ${removed.length} empty routes removed`)
}
