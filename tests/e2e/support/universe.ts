import {
  expect,
  test as base,
  type APIRequestContext,
  type CDPSession,
  type Page,
} from '@playwright/test'
import { motion } from '../../../tokens/generated/tokens.ts'
import { installThreeHook, threeReader, type ThreeReader } from './three-hook.ts'
import { createTouch, type Touch } from './touch.ts'

// Shared setup for the universe tests (feature 02, research R8). Failures are forced from the
// test side; the site has no test switches.

/** GPU names detect-gpu can rate. Headless Chromium reports SwiftShader, which it rates tier 0. */
export const GPU_NAME = {
  laptop: 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 6GB Direct3D11 vs_5_0 ps_5_0, D3D11)',
  phone: 'Mali-G710',
} as const

/** The date every universe test runs on: the planets' places depend on it (FR-043, D-085). */
export const TEST_DATE = Date.parse('2026-12-23T12:00:00Z')

/** Moves the page's date to `date` at each load. Timers and frames keep their real speed. */
function startAt(date: number) {
  const RealDate = Date
  const offset = date - RealDate.now()
  const now = () => RealDate.now() + offset
  window.Date = new Proxy(RealDate, {
    construct: (target, args, newTarget) =>
      Reflect.construct(target, args.length > 0 ? args : [now()], newTarget) as object,
    apply: () => new RealDate(now()).toString(),
    get: (target, key, receiver) =>
      key === 'now' ? now : (Reflect.get(target, key, receiver) as unknown),
  })
}

export type UniverseStatus = 'off' | 'checking' | 'loading' | 'ready' | 'failed'

export interface FileGroup {
  files: { path: string; bytes: number }[]
  /** Total raw bytes. */
  bytes: number
}

/** The hero's files, plus the System's own chunks as a second group (feature 003). */
export interface UniverseManifest extends FileGroup {
  system?: FileGroup
}

/**
 * Makes SwiftShader pass for a real GPU: reports `gpuName` for RENDERER and
 * UNMASKED_RENDERER_WEBGL on both WebGL contexts, and drops `failIfMajorPerformanceCaveat`, which
 * the device check sets to refuse software rendering (research R8).
 */
function reportGpuName(gpuName: string) {
  const UNMASKED_RENDERER = 0x9246
  const RENDERER = 0x1f01
  const canvas = HTMLCanvasElement.prototype
  const getContext = canvas.getContext
  canvas.getContext = function (this: HTMLCanvasElement, type: string, options?: unknown) {
    const rest =
      options && typeof options === 'object'
        ? { ...options, failIfMajorPerformanceCaveat: false }
        : options
    return (getContext as (...a: unknown[]) => unknown).call(this, type, rest)
  } as typeof getContext
  for (const Context of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const original = Context.prototype.getParameter
    Context.prototype.getParameter = function (this: WebGLRenderingContext, name: number) {
      if (name === UNMASKED_RENDERER || name === RENDERER) return gpuName
      return original.call(this, name)
    } as typeof original
  }
}

/** Gives a shared link's scene a minute instead of the site's 8 s (D-096): CI draws without a GPU. */
function waitLonger(deadline: number) {
  const original = window.setTimeout
  window.setTimeout = ((run: TimerHandler, delay?: number, ...rest: unknown[]) =>
    original(run, delay === deadline ? 60_000 : delay, ...rest)) as typeof window.setTimeout
}

/** Makes the next WebGL draw call throw once `window.__spCrash` is true (US4, SC-006). */
function crashOnDraw() {
  const flag = window as unknown as { __spCrash?: boolean }
  for (const Context of [WebGLRenderingContext, WebGL2RenderingContext]) {
    for (const method of ['drawArrays', 'drawElements'] as const) {
      const original = Context.prototype[method] as (...args: unknown[]) => void
      ;(Context.prototype as unknown as Record<string, unknown>)[method] = function (
        this: WebGLRenderingContext,
        ...args: unknown[]
      ) {
        if (flag.__spCrash) throw new Error('Forced crash (test)')
        return original.apply(this, args)
      }
    }
  }
}

/** Removes WebGL2, for "the device can't run the universe" (FR-020). */
function removeWebGL2() {
  const proto = HTMLCanvasElement.prototype
  const original = proto.getContext
  proto.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
    if (type === 'webgl2') return null
    return (original as (...a: unknown[]) => unknown).call(this, type, ...rest)
  } as typeof original
}

interface Options {
  /** The date the page opens on (ms). Null when a test installs its own clock on another day: two
   * fake dates on one page would add up. */
  testDate: number | null
  /** The GPU name to report; defaults to a laptop or phone GPU by project. */
  gpuName: string | undefined
  /** Lets a slow machine finish a shared link's print-in: the 8 s limit is a minute (D-096). */
  patient: boolean
  /** Install the draw-call crash hook (then set `window.__spCrash = true`). */
  crashHook: boolean
  /** Pretend the device has no WebGL2. */
  noWebGL2: boolean
  /** Console errors that a test expects; anything else fails the test (FR-030, SC-010). */
  allowedConsoleErrors: RegExp[]
}

interface Fixtures {
  /** Console and page errors seen so far. Checked automatically after every test. */
  consoleErrors: string[]
  /** The scene read through three.js's devtools hook (installed before the page loads). */
  three: ThreeReader
  /** Real touch events through the DevTools Protocol (phone flight). */
  touch: Touch
}

// Fixture callbacks name their second argument `provide`, not `use`, so React's hook rule stays quiet.
export const test = base.extend<Options & Fixtures>({
  testDate: [TEST_DATE, { option: true }],
  gpuName: [undefined, { option: true }],
  patient: [false, { option: true }],
  crashHook: [false, { option: true }],
  noWebGL2: [false, { option: true }],
  allowedConsoleErrors: [[], { option: true }],

  page: async ({ page, isMobile, testDate, gpuName, patient, crashHook, noWebGL2 }, provide) => {
    if (testDate !== null) await page.addInitScript(startAt, testDate)
    await page.addInitScript(
      reportGpuName,
      gpuName ?? (isMobile ? GPU_NAME.phone : GPU_NAME.laptop),
    )
    if (patient) await page.addInitScript(waitLonger, motion.arrival.deadline)
    if (crashHook) await page.addInitScript(crashOnDraw)
    if (noWebGL2) await page.addInitScript(removeWebGL2)
    await provide(page)
  },

  three: async ({ page }, provide) => {
    await installThreeHook(page)
    await provide(threeReader(page))
  },

  touch: async ({ page }, provide) => {
    const touch = await createTouch(page)
    await provide(touch)
    await touch.session.detach().catch(() => {})
  },

  consoleErrors: [
    async ({ page, allowedConsoleErrors }, provide) => {
      const errors: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      page.on('pageerror', (error) => errors.push(error.message))
      await provide(errors)
      const unexpected = errors.filter((e) => !allowedConsoleErrors.some((r) => r.test(e)))
      expect(unexpected, 'console errors (FR-030, SC-010)').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

/** Installs Playwright's fake clock before `goto`, paused, so a test steps time itself. */
export async function installClock(page: Page, date = TEST_DATE): Promise<void> {
  await page.clock.install({ time: date })
  await page.clock.pauseAt(date + 1000)
}

/**
 * Waits for `<html data-universe>` to reach a status (data-model.md › Universe status). 15 s, not the
 * default 5: with many workers, software-rendered scenes load slowly. Timing requirements (SC-006's
 * 1 s, the 8 s offer) are measured by their own checks, not by this wait.
 */
export async function waitForUniverse(page: Page, status: UniverseStatus): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('data-universe', status, { timeout: 15_000 })
}

/**
 * Waits until every finite animation on the page has ended (the hero's fade-in after T–00, D-072),
 * so checks such as axe's contrast rule don't read half-faded text. Endless loops (the ✦ glow, the
 * cursor blink) don't count.
 */
export async function settled(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== 'running' ||
          animation.effect?.getComputedTiming().iterations === Infinity,
      ),
  )
}

/** Drops the hero canvas's WebGL context, as a GPU reset would (US4). */
export async function loseContext(page: Page): Promise<void> {
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-engine]')
    const gl = canvas?.getContext('webgl2') ?? canvas?.getContext('webgl')
    const ext = gl?.getExtension('WEBGL_lose_context')
    if (!ext) throw new Error('No WebGL context to lose')
    ext.loseContext()
  })
}

/** The universe's files and sizes, from the server under test (contracts/commands.md). */
export async function readManifest(request: APIRequestContext): Promise<UniverseManifest> {
  const response = await request.get('/universe/files.json')
  expect(response.ok(), '/universe/files.json is missing: run pnpm build').toBe(true)
  return (await response.json()) as UniverseManifest
}

/**
 * Records every value the loading screen shows, from the first paint on, in
 * `window.__spSeen`: lit segments and countdown texts, in order (contracts/hero-dom.md).
 */
export async function recordLoading(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const seen = { segments: [] as number[], countdown: [] as string[] }
    ;(window as unknown as { __spSeen: typeof seen }).__spSeen = seen
    const note = () => {
      const bar = document.querySelector('[role="progressbar"]')
      const box = document.querySelector('.loading')
      const lit = Number(bar?.getAttribute('aria-valuenow') ?? NaN)
      const text = box?.getAttribute('data-countdown')
      if (!Number.isNaN(lit) && seen.segments.at(-1) !== lit) seen.segments.push(lit)
      if (text && seen.countdown.at(-1) !== text) seen.countdown.push(text)
    }
    new MutationObserver(note).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-valuenow', 'data-countdown'],
    })
  })
}

export async function seenLoading(
  page: Page,
): Promise<{ segments: number[]; countdown: string[] }> {
  return page.evaluate(
    () => (window as unknown as { __spSeen: { segments: number[]; countdown: string[] } }).__spSeen,
  )
}

/** The page's own code runs: before that, a click on a link loads a new document. */
export async function listening(page: Page): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('data-universe', /./, { timeout: 15_000 })
}

/** URLs the page requests from now on, in order. */
export function recordRequests(page: Page): string[] {
  const urls: string[] = []
  page.on('request', (request) => urls.push(request.url()))
  return urls
}

/** Whether a URL is a universe file: scene chunks (the hero's and the System's), the manifest, the
 * device check, benchmark data. */
export function isUniverseFile(url: string, manifest?: UniverseManifest): boolean {
  const path = new URL(url).pathname
  if (path === '/universe/files.json' || path.startsWith('/gpu-benchmarks/')) return true
  const files = [...(manifest?.files ?? []), ...(manifest?.system?.files ?? [])]
  return files.some((f) => path === f.path)
}

export interface NetworkReport {
  /** Requests that reached the server, by path. */
  fromNetwork: Map<string, number>
  /** Requests answered from the browser's cache, by path. */
  fromCache: Map<string, number>
}

/**
 * Starts a Chromium DevTools Protocol session that counts network and cache hits per path
 * (research R5: each universe file is fetched once and the import comes from the cache).
 */
export async function watchNetwork(
  page: Page,
): Promise<{ report: NetworkReport; session: CDPSession }> {
  const session = await page.context().newCDPSession(page)
  const report: NetworkReport = { fromNetwork: new Map(), fromCache: new Map() }
  const urls = new Map<string, string>()
  const bump = (map: Map<string, number>, path: string) => map.set(path, (map.get(path) ?? 0) + 1)
  await session.send('Network.enable')
  session.on('Network.requestWillBeSent', (e) => urls.set(e.requestId, e.request.url))
  const cached = new Set<string>()
  session.on('Network.requestServedFromCache', (e) => {
    cached.add(e.requestId)
    const url = urls.get(e.requestId)
    if (url) bump(report.fromCache, new URL(url).pathname)
  })
  session.on('Network.responseReceived', (e) => {
    if (cached.has(e.requestId)) return
    const path = new URL(e.response.url).pathname
    if (e.response.fromDiskCache || e.response.fromPrefetchCache) bump(report.fromCache, path)
    else bump(report.fromNetwork, path)
  })
  return { report, session }
}

/** The flight HUD's root, with its state attributes (contracts/flight-dom.md). */
export const flightHud = (page: Page) => page.locator('.flight-hud')

/** Presses ▶ Launch on the hero (feature 003). With the paused clock, step time yourself. */
export async function launch(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Launch/ }).click()
}

/** Skips a running warp (contracts/controls.md: Space or Esc). */
export async function skipWarp(page: Page): Promise<void> {
  await page.keyboard.press('Escape')
}

/**
 * Launches and skips the warp, then waits until the visitor is flying. With the paused clock,
 * the reveal's flash fade is stepped through.
 */
export async function flyIn(page: Page, { clock = false } = {}): Promise<void> {
  await launch(page)
  await skipWarp(page)
  if (clock) await page.clock.runFor(1000)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 15_000 })
  // The /system push has committed (Back and the Observatory button rely on it).
  await expect(page).toHaveURL(/\/system$/)
}
