import AxeBuilder from '@axe-core/playwright'
import type { Page, Response } from '@playwright/test'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  expect,
  isUniverseFile,
  readManifest,
  test,
  waitForUniverse,
  type UniverseManifest,
} from './support/universe.ts'

// US3: contracts/view-switching.md, contracts/hero-dom.md › Live region announcements (FR-019 to
// FR-022, SC-005).

const announcer = (page: Page) => page.locator('#announcer')
const enter = (page: Page) => page.getByRole('button', { name: 'Enter the universe' })

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
}

/**
 * Records every universe file the page asks for: the manifest, the scene's chunks, the GPU
 * benchmark data, and the device-check chunk (the only plain-side script that names the
 * benchmarks' folder).
 */
function recordUniverse(page: Page, manifest: UniverseManifest): string[] {
  const seen: string[] = []
  page.on('request', (request) => {
    if (isUniverseFile(request.url(), manifest)) seen.push(new URL(request.url()).pathname)
  })
  page.on('response', async (response: Response) => {
    if (!response.url().endsWith('.js')) return
    const body = await response.text().catch(() => '')
    if (body.includes('gpu-benchmarks')) seen.push(new URL(response.url()).pathname)
  })
  return seen
}

/** Watches the poster's transforms and opacity while a switch plays (S3). */
async function watchSwap(page: Page) {
  await page.evaluate(() => {
    const seen = { moved: false, faded: false, longest: 0 }
    ;(window as unknown as { __spSwap: typeof seen }).__spSwap = seen
    const sample = () => {
      for (const animation of document.getAnimations()) {
        // Only the poster's parts: the ✦'s glow and the hero's own animations don't count.
        const effect = animation.effect as KeyframeEffect | null
        if (!effect?.target?.matches('.site-header, main, .site-footer, .universe-layer')) continue
        const keyframes = effect.getKeyframes()
        if (keyframes.some((k) => k.transform && k.transform !== 'none')) seen.moved = true
        if (keyframes.some((k) => k.opacity !== undefined)) seen.faded = true
        const timing = animation.effect?.getComputedTiming()
        if (timing?.duration && typeof timing.duration === 'number')
          seen.longest = Math.max(seen.longest, timing.duration)
      }
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
}

const swap = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __spSwap: { moved: boolean; faded: boolean; longest: number } })
        .__spSwap,
  )

test('plain view from the hero: S3, "Plain view on", focus on the h1, remembered', async ({
  page,
}) => {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await watchSwap(page)
  await page.locator('.hero-plain').click()
  await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
  await expect(announcer(page)).toHaveText('Plain view on')
  await expect(page.locator('#hero-name')).toBeFocused()
  expect((await swap(page)).moved).toBe(true)
  await expect(page.locator('.universe-layer')).toHaveCount(0)
  await axe(page)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBe('plain')
})

test('plain view remembered: three pages, no universe file, and the offer is shown', async ({
  page,
  request,
}) => {
  const manifest = await readManifest(request)
  await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
  const seen = recordUniverse(page, manifest)
  for (const path of ['/', '/about', '/system']) {
    await page.goto(path)
    await expect(enter(page)).toBeVisible()
    await page.waitForLoadState('networkidle')
  }
  expect(seen).toEqual([])
})

test('Enter the universe on /colophon: the hero on /, "Universe on", remembered', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('sp:test-seeded')) {
      sessionStorage.setItem('sp:test-seeded', '1')
      localStorage.setItem('sp:view', 'plain')
    }
  })
  await page.goto('/colophon')
  await watchSwap(page)
  await enter(page).click()
  await expect(page).toHaveURL(/\/$/)
  await waitForUniverse(page, 'ready')
  await expect(announcer(page)).toHaveText('Universe on')
  await expect(page.locator('#hero-name')).toBeFocused()
  expect((await swap(page)).moved).toBe(true)
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBe('universe')
  await axe(page)
})

test('Terminal opens with no poster swap and writes nothing', async ({ page }) => {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await watchSwap(page)
  await page.getByRole('button', { name: 'Terminal' }).click()
  await expect(page.getByRole('dialog', { name: 'Terminal' })).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
  expect((await swap(page)).moved).toBe(false)
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBeNull()
  await axe(page)
})

test('plain view during loading stops it and mounts nothing', async ({ page }) => {
  // Slow the scene's files so the switch lands while they load.
  await page.route('**/_next/static/chunks/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500))
    await route.continue()
  })
  await page.goto('/')
  await waitForUniverse(page, 'loading')
  await page.locator('.loading-plain').click()
  await expect(page.locator('html')).toHaveAttribute('data-universe', 'off')
  await expect(announcer(page)).toHaveText('Plain view on')
  await page.waitForTimeout(2500)
  await expect(page.locator('.universe-layer')).toHaveCount(0)
  await expect(page.locator('canvas')).toHaveCount(0)
})

test.describe('without WebGL2', () => {
  test.use({ noWebGL2: true })

  test('the offer never shows', async ({ page }) => {
    await page.goto('/about')
    await page.waitForLoadState('networkidle')
    await expect(enter(page)).toHaveCount(0)
  })
})

test('reduced motion: S3 is a 250 ms fade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await watchSwap(page)
  await page.locator('.hero-plain').click()
  await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
  await expect(announcer(page)).toHaveText('Plain view on')
  const seen = await swap(page)
  expect(seen.moved).toBe(false)
  expect(seen.faded).toBe(true)
  expect(seen.longest).toBeLessThanOrEqual(motion.duration.reduced)
})
