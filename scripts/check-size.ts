// pnpm check:size: the Brotli size of the scripts each exported page loads (contracts/commands.md).
// Budget from docs/engineering/quality.md: under 150 KB for the plain view. Runs after `pnpm build`.
import { readFileSync, readdirSync } from 'node:fs'
import { join, sep } from 'node:path'
import { brotliCompressSync, constants } from 'node:zlib'
import { scriptElements, startTags } from './html-tags.ts'

/** 150 KB, in bytes. */
export const LIMIT = 150 * 1024

export type PageSize = { page: string; type: string; bytes: number }

/**
 * The scripts a page loads, in order, once each: script tags with `src` (not `nomodule` ones) and
 * `preload` or `modulepreload` links for scripts.
 */
export function pageScripts(html: string): string[] {
  const found: { at: number; src: string }[] = []
  for (const link of startTags(html, 'link')) {
    const rel = (link.attributes.get('rel') ?? '').toLowerCase().split(/\s+/)
    const isScript =
      rel.includes('modulepreload') ||
      (rel.includes('preload') && link.attributes.get('as') === 'script')
    const href = link.attributes.get('href')
    if (isScript && href) found.push({ at: link.start, src: href })
  }
  for (const script of scriptElements(html)) {
    const src = script.attributes.get('src')
    if (src && !script.attributes.has('nomodule')) found.push({ at: script.start, src })
  }
  return [...new Set(found.sort((a, b) => a.at - b.at).map(({ src }) => src))]
}

const TYPES = ['Home', 'Page', 'Project', 'Experiment', 'Extra', 'Forward', '404'] as const

/** The page type, for one report line each. */
export function pageType(page: string): (typeof TYPES)[number] {
  if (page === 'index.html') return 'Home'
  if (page === '404.html') return '404'
  if (['projects.html', 'experiments.html', 'extras.html'].includes(page)) return 'Forward'
  if (page.startsWith('projects/')) return 'Project'
  if (page.startsWith('experiments/')) return 'Experiment'
  if (page.startsWith('extras/')) return 'Extra'
  return 'Page'
}

/** Measures every HTML page of the export. Each script file is compressed once. */
export function measureExport(dir: string): PageSize[] {
  const cache = new Map<string, number>()
  const size = (src: string, page: string) => {
    if (!src.startsWith('/') || src.startsWith('//')) {
      throw new Error(
        `${page} loads ${src} from another site; only this site's scripts are allowed`,
      )
    }
    const path = new URL(src, 'https://site.invalid/').pathname
    let bytes = cache.get(path)
    if (bytes === undefined) {
      let body: Buffer
      try {
        body = readFileSync(join(dir, ...path.split('/').filter(Boolean)))
      } catch {
        throw new Error(`${page} loads ${src}, which is not in the export`)
      }
      bytes = brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length
      cache.set(path, bytes)
    }
    return bytes
  }
  return (readdirSync(dir, { recursive: true }) as string[])
    .map((path) => path.split(sep).join('/'))
    .filter((page) => page.endsWith('.html'))
    .sort()
    .map((page) => {
      const scripts = pageScripts(readFileSync(join(dir, page), 'utf8'))
      // No scripts at all means the markup changed and the check would measure nothing.
      if (scripts.length === 0)
        throw new Error(`${page} loads no scripts that the size check can see`)
      return {
        page,
        type: pageType(page),
        bytes: scripts.reduce((sum, src) => sum + size(src, page), 0),
      }
    })
}

const kb = (bytes: number) => (bytes / 1024).toFixed(1)

/** One line per page type, with its largest page. Exit code 1 if any page is over the limit. */
export function formatSizeReport(pages: PageSize[]): { text: string; exitCode: 0 | 1 } {
  const lines = [`Scripts (Brotli), limit ${kb(LIMIT).replace(/\.0$/, '')} KB:`]
  for (const type of TYPES) {
    const largest = pages.filter((p) => p.type === type).sort((a, b) => b.bytes - a.bytes)[0]
    if (!largest) continue
    const over = largest.bytes > LIMIT ? '  over the limit' : ''
    lines.push(`  ${type.padEnd(12)}${kb(largest.bytes).padStart(5)} KB  ${largest.page}${over}`)
  }
  return { text: lines.join('\n'), exitCode: pages.some((p) => p.bytes > LIMIT) ? 1 : 0 }
}

if (import.meta.main) {
  const { text, exitCode } = formatSizeReport(measureExport('out'))
  if (exitCode === 0) console.log(text)
  else console.error(text)
  process.exitCode = exitCode
}
