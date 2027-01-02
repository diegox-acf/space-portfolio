// pnpm check:size: the Brotli size of the scripts each exported page loads (contracts/commands.md).
// Budget from docs/engineering/quality.md: under 150 KB for the plain view. Runs after `pnpm build`.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, posix, sep } from 'node:path'
import { brotliCompressSync, constants } from 'node:zlib'
import { LAND } from '../src/universe/system/earth-land.ts'
import { findGroup, readChunks } from './chunks.ts'
import { scriptElements, startTags } from './html-tags.ts'

/** 150 KB, in bytes. */
export const LIMIT = 150 * 1024
/**
 * What the hero may weigh (D-184): 280 KB Brotli for the universe and the device's benchmark data. Its
 * budget in quality.md is 1 MB.
 */
export const HERO_LIMIT = 280 * 1024
/** The whole world's budget (quality.md): 4 MB Brotli, the hero plus the System. */
export const WORLD_LIMIT = 4 * 1024 * 1024
/** The terminal's budget (quality.md, D-111): 60 KB Brotli for its code, styles and font. */
export const TERMINAL_LIMIT = 60 * 1024
/** A string only three.js's renderer carries: in a first-load script, it means 3D leaked in. */
const THREE_SIGN = 'WebGLRenderer'
/** Code only the System may carry (feature 004), each by a string that survives the build. */
export const SYSTEM_ONLY = [
  { what: 'Markdown code', sign: 'Cannot close `' },
  { what: 'the land map', sign: LAND.slice(LAND.length / 4, LAND.length / 4 + 60) },
] as const

/** The terminal's entry chunk (src/terminal/console.tsx), and what its styles alone hold. */
export const TERMINAL_MARKER = 'sp:terminal-entry'
const TERMINAL_STYLES = '.terminal-console'
const TERMINAL_NOT_FOUND =
  `Terminal: its files were not found (marker "${TERMINAL_MARKER}"). ` +
  "The size check couldn't measure it."

/** The ship cursor's budget (quality.md, D-134): 8 KB Brotli for its code and styles. */
export const CURSOR_LIMIT = 8 * 1024
/** The class of its layer: only its own code and styles name it (src/cursor/). */
export const CURSOR_MARKER = 'ship-cursor'
const CURSOR_NOT_FOUND =
  `Ship cursor: its files were not found (marker "${CURSOR_MARKER}"). ` +
  "The size check couldn't measure it."

/** Tonight's sky (quality.md, feature 009): 120 KB Brotli for all of it, 60 KB for the star file. */
export const SKY_LIMIT = 120 * 1024
export const STARS_LIMIT = 60 * 1024
/** Its screen, its star file and its numbers and words. */
export const SKY_MARKERS = ['sp:sky-screen', 'sp:sky-stars', 'sp:sky-tonight'] as const
const skyNotFound = (marker: string) =>
  `Sky: its files were not found (marker "${marker}"). The size check couldn't measure it.`

/** The sounds (quality.md, D-148): 10 KB Brotli, in a file of their own. */
export const SOUND_LIMIT = 10 * 1024
/** What only their code makes: the one limiter (src/audio/engine.ts). */
export const SOUND_MARKER = 'createDynamicsCompressor'
const SOUND_NOT_FOUND =
  `Sound: its file was not found (marker "${SOUND_MARKER}"). ` +
  "The size check couldn't measure it."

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

const brotli = (body: Buffer) =>
  brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length

const posixFiles = (dir: string) =>
  (readdirSync(dir, { recursive: true }) as string[]).map((path) => path.split(sep).join('/'))

/** Reads the export's own scripts by their URL, once each. Other sites' scripts stop the check. */
function scriptReader(dir: string) {
  const cache = new Map<string, Buffer>()
  return (src: string, page: string): { path: string; body: Buffer } => {
    if (!src.startsWith('/') || src.startsWith('//')) {
      throw new Error(
        `${page} loads ${src} from another site; only this site's scripts are allowed`,
      )
    }
    const path = new URL(src, 'https://site.invalid/').pathname
    let body = cache.get(path)
    if (body === undefined) {
      try {
        body = readFileSync(join(dir, ...path.split('/').filter(Boolean)))
      } catch {
        throw new Error(`${page} loads ${src}, which is not in the export`)
      }
      cache.set(path, body)
    }
    return { path, body }
  }
}

/** The export's HTML pages with the scripts each one loads on first paint. */
function pagesWithScripts(dir: string): { page: string; scripts: string[] }[] {
  return posixFiles(dir)
    .filter((page) => page.endsWith('.html'))
    .sort()
    .map((page) => {
      const scripts = pageScripts(readFileSync(join(dir, page), 'utf8'))
      // No scripts at all means the markup changed and the check would measure nothing.
      if (scripts.length === 0)
        throw new Error(`${page} loads no scripts that the size check can see`)
      return { page, scripts }
    })
}

/** Measures every HTML page of the export. Each script file is compressed once. */
export function measureExport(dir: string): PageSize[] {
  const read = scriptReader(dir)
  const sizes = new Map<string, number>()
  const size = (src: string, page: string) => {
    const { path, body } = read(src, page)
    let bytes = sizes.get(path)
    if (bytes === undefined) {
      bytes = brotli(body)
      sizes.set(path, bytes)
    }
    return bytes
  }
  return pagesWithScripts(dir).map(({ page, scripts }) => ({
    page,
    type: pageType(page),
    bytes: scripts.reduce((sum, src) => sum + size(src, page), 0),
  }))
}

export type Found3d = { page: string; script: string }

/** First-load scripts that carry three.js: none may (FR-021, contracts/commands.md). */
export function firstLoad3d(dir: string): Found3d[] {
  const read = scriptReader(dir)
  return pagesWithScripts(dir).flatMap(({ page, scripts }) =>
    scripts
      .filter((src) => read(src, page).body.includes(THREE_SIGN))
      .map((script) => ({ page, script })),
  )
}

export type Stray = { what: string; script: string; page?: string }

/** Markdown code or the land map outside the System: in a first load (with its page), or the hero. */
export function strayCode(dir: string): Stray[] {
  const read = scriptReader(dir)
  const found = (script: string, from: string, page?: string): Stray[] =>
    SYSTEM_ONLY.filter(({ sign }) => read(script, from).body.includes(sign)).map(({ what }) => ({
      what,
      script,
      ...(page ? { page } : {}),
    }))
  return [
    ...systemPaths(dir).hero.flatMap((path) => found(path, 'universe/files.json')),
    ...pagesWithScripts(dir).flatMap(({ page, scripts }) =>
      scripts.flatMap((src) => found(src, page, page)),
    ),
  ]
}

export type HeroSize = { bytes: number; chunks: number; benchmark: number }

/** The hero's download: the universe chunks plus the largest GPU benchmark file, in Brotli. */
export function measureHero(dir: string): HeroSize {
  let listed: unknown
  try {
    listed = JSON.parse(readFileSync(join(dir, 'universe', 'files.json'), 'utf8'))
  } catch {
    throw new Error('Hero: universe/files.json is missing from the export; run pnpm build')
  }
  const files = (listed as { files?: unknown }).files
  if (!Array.isArray(files) || !files.every((file) => typeof file?.path === 'string'))
    throw new Error('Hero: universe/files.json is not a file list')
  if (files.length === 0) throw new Error('Hero: universe/files.json lists no files')
  const read = scriptReader(dir)
  const chunks = (files as { path: string }[]).reduce(
    (sum, file) => sum + brotli(read(file.path, 'universe/files.json').body),
    0,
  )
  // The build copies the benchmark data (pnpm build runs copy-gpu-benchmarks); missing is a bug.
  const benchmarks = join(dir, 'gpu-benchmarks')
  if (!existsSync(benchmarks))
    throw new Error('Hero: gpu-benchmarks is missing from the export; run pnpm build')
  let benchmark = 0
  for (const file of posixFiles(benchmarks)) {
    if (file.endsWith('.json'))
      benchmark = Math.max(benchmark, brotli(readFileSync(join(benchmarks, file))))
  }
  return { bytes: chunks + benchmark, chunks, benchmark }
}

/** The paths in universe/files.json's `system` group. Throws when it has none. */
function systemPaths(dir: string): { hero: string[]; system: string[] } {
  let listed: unknown
  try {
    listed = JSON.parse(readFileSync(join(dir, 'universe', 'files.json'), 'utf8'))
  } catch {
    throw new Error('Whole world: universe/files.json is missing from the export; run pnpm build')
  }
  const paths = (group: unknown): string[] | null => {
    const files = (group as { files?: unknown } | undefined)?.files
    return Array.isArray(files) && files.every((file) => typeof file?.path === 'string')
      ? (files as { path: string }[]).map((file) => file.path)
      : null
  }
  const system = paths((listed as { system?: unknown }).system)
  if (!system || system.length === 0)
    throw new Error('Whole world: universe/files.json has no system group; run pnpm build')
  return { hero: paths(listed) ?? [], system }
}

/** The Brotli size of the System's own chunks (feature 003). */
export function measureSystem(dir: string): number {
  const read = scriptReader(dir)
  return systemPaths(dir).system.reduce(
    (sum, path) => sum + brotli(read(path, 'universe/files.json').body),
    0,
  )
}

export type SystemPlace = { inHero: string[]; firstLoad: Found3d[] }

/** System chunks that leaked into the hero's files or a page's first load: none may (D-080). */
export function misplacedSystem(dir: string): SystemPlace {
  const { hero, system } = systemPaths(dir)
  const own = new Set(system)
  return {
    inHero: hero.filter((path) => own.has(path)),
    firstLoad: pagesWithScripts(dir).flatMap(({ page, scripts }) =>
      scripts.filter((src) => own.has(src)).map((script) => ({ page, script })),
    ),
  }
}

export interface TerminalSize {
  code: number
  styles: number
  font: number
  /** Where the terminal's files must not be: a page's first load, or the universe's file list. */
  upFront: { page: string; file: string }[]
  /** What the terminal's own code must not hold. */
  heavy: { what: string; file: string }[]
}

/** The stylesheets a page loads and the fonts it preloads. */
function pageStyles(html: string): string[] {
  return startTags(html, 'link').flatMap(({ attributes }) => {
    const rel = (attributes.get('rel') ?? '').toLowerCase().split(/\s+/)
    const wanted =
      rel.includes('stylesheet') ||
      (rel.includes('preload') && ['style', 'font'].includes(attributes.get('as') ?? ''))
    const href = attributes.get('href')
    return wanted && href ? [href] : []
  })
}

/** Every page with the scripts, styles and fonts it loads up front, and what they all share. */
function firstLoads(dir: string) {
  const pages = posixFiles(dir)
    .filter((page) => page.endsWith('.html'))
    .sort()
    .map((page) => {
      const html = readFileSync(join(dir, page), 'utf8')
      return { page, files: [...pageScripts(html), ...pageStyles(html)] }
    })
  const shared = new Set(
    (pages[0]?.files ?? []).filter((file) => pages.every(({ files }) => files.includes(file))),
  )
  return { pages, shared }
}

export interface CursorSize {
  code: number
  styles: number
  /** Where its own files must not be: a page's first load, or the universe's file list. */
  upFront: { page: string; file: string }[]
  /** Its files that hold 3D code. */
  heavy: string[]
}

/**
 * The ship cursor's download, and whether it stays its own (feature 008, D-134). The rocket's shapes
 * are shared with the warp, so only the files that name its layer have to stay out of the rest.
 */
export function measureCursor(dir: string): CursorSize {
  const read = scriptReader(dir)
  const { pages, shared } = firstLoads(dir)
  const files = findGroup(
    dir,
    readChunks(dir, CURSOR_NOT_FOUND),
    CURSOR_MARKER,
    CURSOR_NOT_FOUND,
    shared,
  ).files.map((file) => file.path)
  const holds = (file: string, sign: string) => read(file, 'the ship cursor').body.includes(sign)
  const own = (file: string) => /\.(js|css)$/.test(file) && holds(file, CURSOR_MARKER)
  const total = (end: string) =>
    files
      .filter((file) => file.endsWith(end))
      .reduce((sum, file) => sum + brotli(read(file, 'the ship cursor').body), 0)
  const { hero, system } = systemPaths(dir)
  return {
    code: total('.js'),
    styles: total('.css'),
    upFront: [
      ...pages.flatMap(({ page, files: loaded }) =>
        loaded.filter(own).map((file) => ({ page, file })),
      ),
      ...[...hero, ...system].filter(own).map((file) => ({ page: 'universe/files.json', file })),
    ],
    heavy: files.filter((file) => holds(file, THREE_SIGN)),
  }
}

/** The packed star list in a chunk's code. */
const starsIn = (code: string) => /sp:sky-stars[^"'`]*/.exec(code)?.[0] ?? ''

export interface SkySize {
  bytes: number
  stars: number
  /** Where a file with one of its markers must not be: a page's first load, or the universe's list. */
  upFront: { page: string; file: string }[]
}

/**
 * Everything the sky adds to what the hero has (feature 009). The planets' formulas are shared with
 * the System: they count here, and may be in its files.
 */
export function measureSky(dir: string): SkySize {
  const read = scriptReader(dir)
  const { pages, shared } = firstLoads(dir)
  const { hero, system } = systemPaths(dir)
  const skip = new Set([...shared, ...hero])
  const files = new Set(
    SKY_MARKERS.flatMap((marker) => {
      const missing = skyNotFound(marker)
      return findGroup(dir, readChunks(dir, missing), marker, missing, skip).files.map(
        (file) => file.path,
      )
    }),
  )
  const holds = (file: string, sign: string) => read(file, 'the sky').body.includes(sign)
  const own = (file: string) =>
    file.endsWith('.js') && SKY_MARKERS.some((marker) => holds(file, marker))
  const total = (wanted: string[]) =>
    wanted.reduce((sum, file) => sum + brotli(read(file, 'the sky').body), 0)
  return {
    bytes: total([...files]),
    // They share a file with the screen: measured on their own, as the string they are.
    stars: brotli(
      Buffer.from([...files].map((file) => starsIn(String(read(file, 'the sky').body))).join('')),
    ),
    upFront: [...pages, { page: 'universe/files.json', files: [...hero, ...system] }].flatMap(
      ({ page, files: loaded }) => loaded.filter(own).map((file) => ({ page, file })),
    ),
  }
}

export interface SoundSize {
  bytes: number
  /** Where its file must not be: a page's first load, or the universe's file list. */
  upFront: { page: string; file: string }[]
}

/** The sounds' download beyond what every page and the hero have, and whether it stays its own (D-148). */
export function measureSound(dir: string): SoundSize {
  const read = scriptReader(dir)
  const { pages, shared } = firstLoads(dir)
  const { hero, system } = systemPaths(dir)
  const chunks = readChunks(dir, SOUND_NOT_FOUND)
  const files = findGroup(
    dir,
    chunks,
    SOUND_MARKER,
    SOUND_NOT_FOUND,
    new Set([...shared, ...hero]),
  ).files.map((file) => file.path)
  const own = (file: string) =>
    file.endsWith('.js') && read(file, 'the sounds').body.includes(SOUND_MARKER)
  return {
    bytes: files.reduce((sum, file) => sum + brotli(read(file, 'the sounds').body), 0),
    upFront: [...pages, { page: 'universe/files.json', files: [...hero, ...system] }].flatMap(
      ({ page, files: loaded }) => loaded.filter(own).map((file) => ({ page, file })),
    ),
  }
}

/** The terminal's download, and whether it stays out of everything else (feature 005). */
export function measureTerminal(dir: string): TerminalSize {
  const read = scriptReader(dir)
  // What every page has already is not the terminal's download.
  const { pages, shared } = firstLoads(dir)
  const group = findGroup(
    dir,
    readChunks(dir, TERMINAL_NOT_FOUND),
    TERMINAL_MARKER,
    TERMINAL_NOT_FOUND,
    new Set(),
  ).files.map((file) => file.path)
  const holds = (file: string, sign: string) => read(file, 'the terminal').body.includes(sign)
  const styles = group.filter((file) => file.endsWith('.css'))
  const fonts = styles
    .filter((file) => holds(file, TERMINAL_STYLES))
    .flatMap((file) =>
      [
        ...read(file, 'the terminal')
          .body.toString('utf8')
          .matchAll(/url\(["']?([^"')]+)["']?\)/g),
      ]
        .map((match) => match[1] ?? '')
        .filter((url) => /\.woff2?($|\?)/.test(url))
        .map((url) => posix.join('/', posix.dirname(file), url)),
    )
  const own = new Set([
    ...group.filter((file) => holds(file, TERMINAL_MARKER) || holds(file, TERMINAL_STYLES)),
    ...fonts,
  ])
  const total = (files: string[]) =>
    [...new Set(files)]
      .filter((file) => own.has(file) || !shared.has(file))
      .reduce((sum, file) => sum + brotli(read(file, 'the terminal').body), 0)
  const code = group.filter((file) => file.endsWith('.js'))
  const { hero, system } = systemPaths(dir)
  const banned = [{ what: '3D code', sign: THREE_SIGN }, SYSTEM_ONLY[0]]
  return {
    code: total(code),
    styles: total(styles),
    font: total(fonts),
    upFront: [...pages, { page: 'universe/files.json', files: [...hero, ...system] }].flatMap(
      ({ page, files }) => files.filter((file) => own.has(file)).map((file) => ({ page, file })),
    ),
    heavy: code.flatMap((file) =>
      banned.filter(({ sign }) => holds(file, sign)).map(({ what }) => ({ what, file })),
    ),
  }
}

const kb = (bytes: number) => (bytes / 1024).toFixed(1)

/**
 * One line per page type, with its largest page, then the hero and first-load lines when given.
 * Exit code 1 if any page is over the limit, the hero is over its limit, or 3D code is in a first load.
 */
export function formatSizeReport(
  pages: PageSize[],
  universe?: {
    hero: HeroSize
    firstLoad3d: Found3d[]
    system?: SystemPlace & { bytes: number }
    stray?: Stray[]
    terminal?: TerminalSize
    cursor?: CursorSize
    sky?: SkySize
    sound?: SoundSize
  },
): { text: string; exitCode: 0 | 1 } {
  const lines = [`Scripts (Brotli), limit ${kb(LIMIT).replace(/\.0$/, '')} KB:`]
  let failed = pages.some((p) => p.bytes > LIMIT)
  for (const type of TYPES) {
    const largest = pages.filter((p) => p.type === type).sort((a, b) => b.bytes - a.bytes)[0]
    if (!largest) continue
    const over = largest.bytes > LIMIT ? '  over the limit' : ''
    lines.push(`  ${type.padEnd(12)}${kb(largest.bytes).padStart(5)} KB  ${largest.page}${over}`)
  }
  if (universe) {
    const { hero, firstLoad3d: found, system, stray = [], terminal, cursor, sky, sound } = universe
    if (hero.bytes > HERO_LIMIT) {
      failed = true
      lines.push(`Hero: ${kb(hero.bytes)} KB is over 280 KB (its budget is 1 MB)`)
    } else {
      lines.push(
        `Hero: ${kb(hero.bytes)} KB (Brotli) of 280 KB · universe chunks ${kb(hero.chunks)} KB + ` +
          `largest GPU benchmark ${kb(hero.benchmark)} KB`,
      )
    }
    if (system) {
      const world = hero.bytes + system.bytes
      if (world > WORLD_LIMIT) {
        failed = true
        lines.push(`Whole world: ${kb(world)} KB is over 4 MB`)
      } else {
        lines.push(
          `Whole world: ${kb(world)} KB (Brotli) of 4 MB · hero ${kb(hero.bytes)} KB + ` +
            `system ${kb(system.bytes)} KB`,
        )
      }
      if (system.inHero.length > 0 || system.firstLoad.length > 0) failed = true
      for (const path of system.inHero)
        lines.push(`Hero: the system chunk ${path} is in the hero's files`)
      for (const { page, script } of system.firstLoad)
        lines.push(`First load: system chunk ${script} in ${page}`)
    }
    if (terminal) {
      const { code, styles, font, upFront, heavy } = terminal
      const bytes = code + styles + font
      if (bytes > TERMINAL_LIMIT || upFront.length > 0 || heavy.length > 0) failed = true
      lines.push(
        bytes > TERMINAL_LIMIT
          ? `Terminal: ${kb(bytes)} KB is over 60 KB`
          : `Terminal: ${kb(bytes)} KB (Brotli) of 60 KB · code ${kb(code)} KB + ` +
              `styles ${kb(styles)} KB + font ${kb(font)} KB`,
      )
      for (const { page, file } of upFront)
        lines.push(`First load: the terminal's ${file} is in ${page}`)
      for (const { what, file } of heavy) lines.push(`Terminal: ${what} found in ${file}`)
    }
    if (cursor) {
      const { code, styles, upFront, heavy } = cursor
      const bytes = code + styles
      if (bytes > CURSOR_LIMIT || upFront.length > 0 || heavy.length > 0) failed = true
      lines.push(
        bytes > CURSOR_LIMIT
          ? `Ship cursor: ${kb(bytes)} KB is over 8 KB`
          : `Ship cursor: ${kb(bytes)} KB (Brotli) of 8 KB · code ${kb(code)} KB + ` +
              `styles ${kb(styles)} KB`,
      )
      for (const { page, file } of upFront)
        lines.push(`First load: the ship cursor's ${file} is in ${page}`)
      for (const file of heavy) lines.push(`Ship cursor: 3D code found in ${file}`)
    }
    if (sky) {
      const { bytes, stars, upFront } = sky
      if (bytes > SKY_LIMIT || stars > STARS_LIMIT || upFront.length > 0) failed = true
      lines.push(
        bytes > SKY_LIMIT
          ? `Sky: ${kb(bytes)} KB is over 120 KB`
          : `Sky: ${kb(bytes)} KB (Brotli) of 120 KB · stars ${kb(stars)} KB of 60 KB`,
      )
      if (stars > STARS_LIMIT) lines.push(`Sky: the star file's ${kb(stars)} KB is over 60 KB`)
      for (const { page, file } of upFront)
        lines.push(`First load: the sky's ${file} is in ${page}`)
    }
    if (sound) {
      const { bytes, upFront } = sound
      if (bytes > SOUND_LIMIT || upFront.length > 0) failed = true
      lines.push(
        bytes > SOUND_LIMIT
          ? `Sound: ${kb(bytes)} KB is over 10 KB`
          : `Sound: ${kb(bytes)} KB (Brotli) of 10 KB`,
      )
      for (const { page, file } of upFront)
        lines.push(`First load: the sounds' ${file} is in ${page}`)
    }
    if (stray.length > 0) failed = true
    for (const { what, script, page } of stray)
      lines.push(
        page
          ? `First load: ${what} found in ${page} (${script})`
          : `Hero: ${what} is in the hero's files (${script})`,
      )
    if (found.length > 0) failed = true
    for (const { page, script } of found)
      lines.push(`First load: 3D code found in ${page} (${script})`)
    if (found.length === 0) lines.push('First load: no 3D code on any page')
  }
  return { text: lines.join('\n'), exitCode: failed ? 1 : 0 }
}

if (import.meta.main) {
  const { text, exitCode } = formatSizeReport(measureExport('out'), {
    hero: measureHero('out'),
    firstLoad3d: firstLoad3d('out'),
    system: { bytes: measureSystem('out'), ...misplacedSystem('out') },
    stray: strayCode('out'),
    terminal: measureTerminal('out'),
    cursor: measureCursor('out'),
    sky: measureSky('out'),
    sound: measureSound('out'),
  })
  if (exitCode === 0) console.log(text)
  else console.error(text)
  process.exitCode = exitCode
}
