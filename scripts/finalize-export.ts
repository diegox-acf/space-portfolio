// Runs after `next build` (pnpm build): fixes what the static export gets wrong (research R8)
// and writes each page's security policy (research R1, contracts/headers.md).
import { createHash } from 'node:crypto'
import {
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join, sep } from 'node:path'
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

if (import.meta.main) {
  const { renamed, removed } = finalizeExport('out')
  const pages = addPolicies('out')
  console.log(
    `Export: ${renamed} prefetch files renamed, ${removed.length} empty routes removed, ` +
      `policy written into ${pages} pages`,
  )
}
