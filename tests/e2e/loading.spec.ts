import AxeBuilder from '@axe-core/playwright'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  expect,
  TEST_DATE,
  readManifest,
  recordLoading,
  seenLoading,
  test,
  waitForUniverse,
  watchNetwork,
  type UniverseManifest,
} from './support/universe.ts'

// US1: the name first, then a short, honest loading screen (FR-003 to FR-006, SC-001, SC-002).

/** Holds the universe's chunks until the test lets them go, so loading stays on screen. */
async function holdUniverse(page: import('@playwright/test').Page, manifest: UniverseManifest) {
  const paths = new Set(manifest.files.map((file) => file.path))
  await page.route(
    (url) => paths.has(url.pathname),
    () => {
      // Never answered: the request stays pending until the loader aborts it.
    },
  )
}

test('the name paints before any universe file arrives', async ({ page, request }) => {
  const manifest = await readManifest(request)
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  const timing = await page.evaluate(
    (paths) => {
      const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? Infinity
      const universe = performance
        .getEntriesByType('resource')
        .filter((entry) => {
          // FR-021: the scene's code, the manifest and the device check's benchmark data.
          const path = new URL(entry.name).pathname
          return (
            paths.includes(path) ||
            path === '/universe/files.json' ||
            path.startsWith('/gpu-benchmarks/')
          )
        })
        .map((entry) => (entry as PerformanceResourceTiming).responseStart)
      return { fcp, firstUniverse: Math.min(...universe), count: universe.length }
    },
    manifest.files.map((file) => file.path),
  )
  expect(timing.count).toBeGreaterThan(0)
  expect(timing.fcp).toBeLessThan(timing.firstUniverse)
})

test('the ring follows the download to 12 and T–00, then the universe is ready', async ({
  page,
}) => {
  await recordLoading(page)
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  const seen = await seenLoading(page)
  expect(seen.segments.at(-1)).toBe(12)
  expect(seen.segments).toEqual([...seen.segments].sort((a, b) => a - b))
  expect(seen.countdown.at(-1)).toBe('T–00')
  expect(seen.countdown).toEqual(
    ['T–03', 'T–02', 'T–01', 'T–00'].filter((text) => seen.countdown.includes(text)),
  )
})

test('at T–00 the loading screen fades out with the stamp, leaving nothing on the scene', async ({
  page,
}) => {
  // When the stamp starts, jump every loading animation to its last frame and read how much of the
  // ring, countdown and patch still shows (the scene fades in under them at the same time).
  await page.addInitScript(() => {
    const seen = { stampEnd: null as Record<string, number> | null }
    ;(window as unknown as { __spStamp: typeof seen }).__spStamp = seen
    const shown = (element: Element | null) => {
      let opacity = 1
      for (let node = element; node; node = node.parentElement)
        opacity *= Number(getComputedStyle(node).opacity)
      return opacity
    }
    new MutationObserver(() => {
      const box = document.querySelector('.loading[data-stamp]')
      if (!box || seen.stampEnd) return
      const animations = box.getAnimations({ subtree: true })
      const end = Math.max(
        0,
        ...animations.map((a) => Number(a.effect?.getComputedTiming().endTime ?? 0)),
      )
      for (const animation of animations) {
        animation.pause()
        animation.currentTime = end - 1
      }
      seen.stampEnd = {
        ring: shown(box.querySelector('.loading-segments')),
        countdown: shown(box.querySelector('.loading-countdown')),
        patch: shown(box.querySelector('.loading-patch')),
      }
      for (const animation of animations) animation.play()
    }).observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['data-stamp'],
      childList: true,
    })
  })
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.loading')).toHaveCount(0)
  const stamp = await page.evaluate(
    () =>
      (window as unknown as { __spStamp: { stampEnd: Record<string, number> | null } }).__spStamp,
  )
  expect(stamp.stampEnd).not.toBeNull()
  for (const opacity of Object.values(stamp.stampEnd!)) expect(opacity).toBeLessThan(0.05)
})

// D-072: the hero waits until the loading screen has left; no frame shows both.
test('the hero fades in only after the loading screen has gone', async ({ page }) => {
  await page.addInitScript(() => {
    const seen = { both: 0, frames: 0, stamped: false }
    ;(window as unknown as { __spBoth: typeof seen }).__spBoth = seen
    const shown = (element: Element | null) => {
      if (!element) return 0
      let opacity = 1
      for (let node: Element | null = element; node; node = node.parentElement) {
        const style = getComputedStyle(node)
        if (style.display === 'none' || style.visibility === 'hidden') return 0
        opacity *= Number(style.opacity)
      }
      return opacity
    }
    const sample = () => {
      const loading = shown(document.querySelector('.loading'))
      if (document.querySelector('.loading[data-stamp]')) seen.stamped = true
      const hero = Math.max(
        shown(document.querySelector('.universe-scene')),
        shown(document.querySelector('.hero-actions')),
        shown(document.querySelector('.tagline-type-line')),
      )
      if (seen.stamped || hero > 0) seen.frames++
      if (loading > 0 && hero > 0) seen.both++
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.loading')).toHaveCount(0)
  await page.waitForTimeout(800)
  const seen = await page.evaluate(
    () =>
      (window as unknown as { __spBoth: { both: number; frames: number; stamped: boolean } })
        .__spBoth,
  )
  expect(seen.stamped).toBe(true)
  expect(seen.frames).toBeGreaterThan(0)
  expect(seen.both).toBe(0)
})

test('reduced motion: no stamp, and the hero shows at its first frame', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.loading')).toHaveCount(0)
  await expect(page.locator('.hero-actions')).toBeVisible()
})

test('each universe file comes from the server once, and the import from the cache', async ({
  page,
  request,
}) => {
  const manifest = await readManifest(request)
  const { report } = await watchNetwork(page)
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  for (const file of manifest.files) {
    expect(report.fromNetwork.get(file.path), `${file.path} from the server`).toBe(1)
    expect(report.fromCache.get(file.path) ?? 0, `${file.path} from the cache`).toBeGreaterThan(0)
  }
})

test('on a slow download, "continue in plain view" appears after 8 s and lasts one visit', async ({
  page,
  request,
}) => {
  const manifest = await readManifest(request)
  await holdUniverse(page, manifest)
  await page.clock.install({ time: TEST_DATE })
  await page.goto('/')
  await waitForUniverse(page, 'loading')
  const offer = page.getByRole('button', { name: 'continue in plain view' })
  await expect(offer).toBeHidden()
  await page.clock.fastForward(motion.plainOffer)
  await offer.click()
  await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
  await waitForUniverse(page, 'off')
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBeNull()

  await page.unrouteAll({ behavior: 'ignoreErrors' })
  await page.reload()
  await waitForUniverse(page, 'ready')
})

test('the loading screen passes axe and never covers the name', async ({ page, request }) => {
  await holdUniverse(page, await readManifest(request))
  await page.goto('/')
  await waitForUniverse(page, 'loading')
  const name = await page.locator('.hero-name').boundingBox()
  const wordmark = await page.locator('.wordmark').boundingBox()
  const ring = await page.locator('.loading-ring').boundingBox()
  expect(name && wordmark && ring).toBeTruthy()
  const overlaps = (a: NonNullable<typeof ring>, b: NonNullable<typeof ring>) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
  expect(overlaps(ring!, name!)).toBe(false)
  expect(overlaps(ring!, wordmark!)).toBe(false)
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`),
  ).toEqual([])
})

test.describe('without WebGL2', () => {
  test.use({ noWebGL2: true })
  test('no loading screen ever shows', async ({ page }) => {
    await recordLoading(page)
    await page.goto('/')
    await waitForUniverse(page, 'off')
    await page.waitForTimeout(500)
    expect((await seenLoading(page)).segments).toEqual([])
    await expect(page.locator('.loading')).toHaveCount(0)
  })
})
