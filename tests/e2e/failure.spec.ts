import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { pickInAutopilot } from './support/flight.ts'
import { expect, loseContext, readManifest, test, waitForUniverse } from './support/universe.ts'

// Shared links here have to finish loading on a machine without a GPU.
test.use({ patient: true })

// US4: contracts/hero-dom.md › Failure notice, contracts/view-switching.md › Rules (FR-024, FR-028,
// SC-006, SC-010, D-059).

const notice = (page: Page) => page.getByRole('alert').filter({ hasText: /universe stopped/i })
const tryAgain = (page: Page) => page.getByRole('button', { name: 'try again' })
const enter = (page: Page) => page.getByRole('button', { name: 'Enter the universe' })

/**
 * Captures every WebGL renderer three.js makes, through its devtools hook (three.js dispatches
 * "observe" for each renderer when `__THREE_DEVTOOLS__` exists), so a test can read its memory
 * counts and context after a failure. The site itself has no test switch.
 */
async function watchRenderers(page: Page) {
  await page.addInitScript(() => {
    const hook = new EventTarget()
    const seen: unknown[] = []
    hook.addEventListener('observe', (event) => {
      const detail = (event as CustomEvent<{ isWebGLRenderer?: boolean }>).detail
      if (detail?.isWebGLRenderer) seen.push(detail)
    })
    Object.assign(window, { __THREE_DEVTOOLS__: hook, __spRenderers: seen })
  })
}

interface RendererReport {
  count: number
  geometries: number
  textures: number
  contextLost: boolean
}

const renderers = (page: Page) =>
  page.evaluate((): RendererReport => {
    const list = (
      window as unknown as {
        __spRenderers: {
          info: { memory: { geometries: number; textures: number } }
          getContext: () => WebGLRenderingContext
        }[]
      }
    ).__spRenderers
    const last = list.at(-1)
    return {
      count: list.length,
      geometries: last?.info.memory.geometries ?? -1,
      textures: last?.info.memory.textures ?? -1,
      contextLost: last?.getContext().isContextLost() ?? false,
    }
  })

/** After a failure: the plain page for the same address, the notice, nothing 3D left. */
async function expectFallback(page: Page, path: string, startedAt?: number) {
  await expect(notice(page)).toBeVisible()
  if (startedAt !== undefined)
    expect(Date.now() - startedAt, 'plain page within 1 s (SC-006)').toBeLessThan(1000)
  await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
  await expect(page.locator('html')).toHaveAttribute('data-universe', 'failed')
  expect(new URL(page.url()).pathname).toBe(path)
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('#hero-name')).toBeVisible()
  // A failure never writes the remembered choice (contracts/view-switching.md › Rules).
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBeNull()
}

test.describe('a lost WebGL context', () => {
  test('falls back to plain view with the notice, and frees the GPU', async ({ page }) => {
    await watchRenderers(page)
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    const started = Date.now()
    await loseContext(page)
    await expectFallback(page, '/', started)
    // The renderer released its memory and its context (FR-028; research R6).
    await expect
      .poll(() => renderers(page))
      .toMatchObject({ count: 1, geometries: 0, textures: 0, contextLost: true })
    const results = await new AxeBuilder({ page }).include('[role="alert"]').analyze()
    expect(results.violations).toEqual([])
  })
})

test.describe('a crash in a frame', () => {
  test.use({ crashHook: true })

  test('falls back, and "try again" starts the universe again', async ({ page }) => {
    await watchRenderers(page)
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    const started = Date.now()
    await page.evaluate(() => Object.assign(window, { __spCrash: true }))
    await expectFallback(page, '/', started)
    // Nothing else lost the context here: the teardown released it and the memory (FR-028).
    await expect
      .poll(() => renderers(page))
      .toMatchObject({ count: 1, geometries: 0, textures: 0, contextLost: true })

    await page.evaluate(() => Object.assign(window, { __spCrash: false }))
    const button = tryAgain(page)
    const box = await button.boundingBox()
    // Layout can land a hair under a whole pixel (43.999996): round before comparing.
    expect(Math.round(box?.height ?? 0)).toBeGreaterThanOrEqual(44)
    await button.click()
    await expect(notice(page)).toHaveCount(0)
    // Focus doesn't fall to the body when the button leaves: it goes to the hero heading.
    await expect(page.locator('#hero-name')).toBeFocused()
    await waitForUniverse(page, 'ready')
    await expect(page.locator('html')).toHaveAttribute('data-view', 'universe')
  })

  test('a reload after a failure starts the universe again', async ({ page }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await page.evaluate(() => Object.assign(window, { __spCrash: true }))
    await expect(notice(page)).toBeVisible()
    await page.reload()
    await waitForUniverse(page, 'ready')
    await expect(notice(page)).toHaveCount(0)
  })
})

test.describe('a universe file that fails to download', () => {
  // One pattern: a two-item list whose second item is an object (a RegExp) would be read as
  // Playwright's [value, options] pair.
  test.use({ allowedConsoleErrors: [/Failed to load resource|net::ERR_FAILED/i] })

  test('falls back to plain view with the notice', async ({ page, request }) => {
    const manifest = await readManifest(request)
    const paths = new Set(manifest.files.map((file) => file.path))
    await page.route(
      (url) => paths.has(url.pathname),
      (route) => route.abort('failed'),
    )
    await page.goto('/')
    await expectFallback(page, '/')
  })
})

/** Reports `connection` as the browser would with data saver on, or on a 2G connection. */
async function emulateConnection(
  page: Page,
  connection: { saveData: boolean; effectiveType: string },
) {
  await page.addInitScript((value) => {
    Object.defineProperty(Navigator.prototype, 'connection', {
      configurable: true,
      get: () => ({ ...value, addEventListener() {}, removeEventListener() {} }),
    })
  }, connection)
}

for (const connection of [
  { name: 'data saver', saveData: true, effectiveType: '4g' },
  { name: 'a 2G connection', saveData: false, effectiveType: '2g' },
]) {
  test(`${connection.name} with no choice yet: plain, with "Enter the universe"`, async ({
    page,
  }) => {
    await emulateConnection(page, connection)
    await page.goto('/')
    await expect(enter(page)).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
    await expect(page.locator('html')).toHaveAttribute('data-universe', 'off')
    await expect(page.locator('canvas')).toHaveCount(0)
  })
}

test.describe('data saver with the universe remembered', () => {
  // A pixel ratio of 2 shows how sharp it draws: a laptop by its tier, high at 2, medium at 1.5 and low
  // at 1; a phone always starts on low, but sharp (D-164).
  test.use({ deviceScaleFactor: 2 })

  test('the universe starts, one step lower (D-059, D-164)', async ({ page, isMobile }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'universe'))
    await emulateConnection(page, { saveData: true, effectiveType: '4g' })
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    const ratio = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-engine]')
      return canvas ? canvas.width / canvas.clientWidth : 0
    })
    // One step under the test laptop's 1.5, and under a phone's 2.
    expect(ratio).toBeCloseTo(isMobile ? 1.5 : 1, 1)
  })

  test('without data saver the same laptop draws at 1.5, and the same phone at 2', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    const ratio = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-engine]')
      return canvas ? canvas.width / canvas.clientWidth : 0
    })
    expect(ratio).toBeCloseTo(isMobile ? 2 : 1.5, 1)
  })
})

// Feature 003 (US1, FR-037, SC-006): failures in flight take feature 02's failure path.
/** After a failure in flight: the plain page for the address, the notice, nothing 3D left. */
async function expectFlightFallback(page: Page, paths: readonly string[]) {
  await expect(notice(page)).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
  expect(paths).toContain(new URL(page.url()).pathname)
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('.flight-hud')).toHaveCount(0)
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)
  await expect(page.locator('html')).not.toHaveAttribute('data-flight')
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBeNull()
}

/** Launches from the hero and waits until flying. */
async function flyFromHero(page: Page) {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await page.getByRole('button', { name: /Launch/ }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'flying', {
    timeout: 15_000,
  })
}

test.describe('a failure in flight', () => {
  test('a lost context while flying shows the plain map with the notice', async ({ page }) => {
    await flyFromHero(page)
    await loseContext(page)
    await expectFlightFallback(page, ['/system'])
    await expect(page.getByRole('heading', { level: 1, name: 'Map' })).toBeVisible()
  })
})

test.describe('a crash in a frame while flying', () => {
  test.use({ crashHook: true })

  test('shows the plain map with the notice', async ({ page }) => {
    await flyFromHero(page)
    await page.evaluate(() => Object.assign(window, { __spCrash: true }))
    await expectFlightFallback(page, ['/system'])
  })
})

test.describe("the System's files fail to download", () => {
  test.use({ allowedConsoleErrors: [/Failed to load resource|net::ERR_FAILED/i] })

  test('Launch takes the failure path', async ({ page, request }) => {
    const manifest = await readManifest(request)
    const paths = new Set((manifest.system?.files ?? []).map((file) => file.path))
    expect(paths.size).toBeGreaterThan(0)
    await page.route(
      (url) => paths.has(url.pathname),
      (route) => route.abort('failed'),
    )
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await page.getByRole('button', { name: /Launch/ }).click()
    await expectFlightFallback(page, ['/', '/system'])
  })
})

test('ten launches and returns leave the GPU memory where the first return left it (SC-006)', async ({
  page,
}) => {
  test.slow()
  await watchRenderers(page)
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  const cycle = async () => {
    await page.getByRole('button', { name: /Launch/ }).click()
    await page.keyboard.press('Escape')
    await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'flying', {
      timeout: 15_000,
    })
    await page.getByRole('button', { name: 'Observatory' }).click()
    await expect(page.locator('.universe-layer')).toHaveAttribute('data-journey', 'hero', {
      timeout: 15_000,
    })
  }
  /** The memory once the Observatory has drawn again: two reads in a row agree. */
  const settledMemory = async () => {
    let previous = ''
    let now = await renderers(page)
    await expect
      .poll(
        async () => {
          previous = JSON.stringify(now)
          now = await renderers(page)
          return JSON.stringify(now) === previous && now.geometries > 0
        },
        { timeout: 15_000, intervals: [200] },
      )
      .toBe(true)
    return now
  }
  await cycle()
  const first = await settledMemory()
  for (let i = 1; i < 10; i++) await cycle()
  const last = await settledMemory()
  expect(last.count).toBe(1)
  expect(last.geometries).toBe(first.geometries)
  expect(last.textures).toBe(first.textures)
})

// Feature 004 (T066, FR-040, SC-009): failures at a place, and what landings leave behind.
const PLACE = '/contact'
const landed = (page: Page) =>
  expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'landed', {
    timeout: 60_000,
  })

test('a lost context with a card open: its page with the notice, and "try again" returns there', async ({
  page,
}) => {
  test.slow()
  await page.goto(PLACE)
  await landed(page)
  await loseContext(page)
  await expectFlightFallback(page, [PLACE])
  await expect(page.getByRole('heading', { level: 1, name: 'Contact' })).toBeVisible()
  await tryAgain(page).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Contact' })).toBeFocused()
  await landed(page)
  await expect(page).toHaveURL(/\/contact$/)
})

test.describe('a shared link whose files fail', () => {
  test.use({ allowedConsoleErrors: [/Failed to load resource|net::ERR_FAILED/i] })

  test('its page stays with the notice, and "try again" arrives', async ({ page, request }) => {
    test.slow()
    const manifest = await readManifest(request)
    const paths = new Set((manifest.system?.files ?? []).map((file) => file.path))
    let broken = true
    await page.route(
      (url) => paths.has(url.pathname),
      (route) => (broken ? route.abort('failed') : route.continue()),
    )
    await page.goto(PLACE)
    await expectFlightFallback(page, [PLACE])
    broken = false
    await tryAgain(page).click()
    await landed(page)
  })
})

test.describe('a scene that crashes on the first frame of a shared link', () => {
  test.use({ crashHook: true })

  test('its page stays with the notice, and never leaves plain view', async ({ page }) => {
    await page.addInitScript(() => Object.assign(window, { __spCrash: true }))
    await page.goto(PLACE)
    await expectFlightFallback(page, [PLACE])
    await expect(page.getByRole('heading', { level: 1, name: 'Contact' })).toBeVisible()
  })
})

for (const place of [PLACE, '/now'])
  test(`ten landings and take-offs at ${place} leave the GPU memory as after the first (SC-009)`, async ({
    page,
  }) => {
    test.setTimeout(180_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await watchRenderers(page)
    await page.goto(place)
    await landed(page)
    const cycle = async () => {
      await page.keyboard.press('Escape')
      await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'approaching', {
        timeout: 15_000,
      })
      const memory = await renderers(page)
      await page.getByRole('button', { name: /^Land/ }).click()
      await landed(page)
      await expect(page).toHaveURL((url) => url.pathname === place)
      return memory
    }
    const first = await cycle()
    let last = first
    for (let i = 1; i < 10; i++) last = await cycle()
    expect(last.count).toBe(1)
    expect(last.geometries).toBe(first.geometries)
    expect(last.textures).toBe(first.textures)
  })

// Feature 005 (quickstart 23, 24).
const openTerminal = async (page: Page) => {
  await page.keyboard.press('Control+Backquote')
  await expect(page.locator('.terminal')).toBeVisible()
}
const closeTerminal = async (page: Page) => {
  await page.keyboard.press('Escape')
  await expect(page.locator('.terminal')).toHaveCount(0)
}

test('a lost context while the terminal is open: it stays, and the notice waits behind it', async ({
  page,
}) => {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  await openTerminal(page)
  await loseContext(page)
  await expect(page.locator('html')).toHaveAttribute('data-universe', 'failed')
  const line = page.getByRole('textbox', { name: 'Command' })
  await line.fill('whoami')
  await line.press('Enter')
  await expect(page.locator('.terminal-block').last()).toContainText('Diego Adrian')
  await closeTerminal(page)
  await expectFallback(page, '/')
})

test('ten openings in flight leave memory and listeners as after the first (SC-010)', async ({
  page,
}) => {
  test.slow()
  await watchRenderers(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/system')
  await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'flying', {
    timeout: 60_000,
  })
  const browser = await page.context().newCDPSession(page)
  await browser.send('Performance.enable')
  const measure = async () => {
    await browser.send('HeapProfiler.collectGarbage')
    const { metrics } = await browser.send('Performance.getMetrics')
    const value = (name: string) => metrics.find((metric) => metric.name === name)!.value
    const { geometries, textures } = await renderers(page)
    return {
      geometries,
      textures,
      listeners: value('JSEventListeners'),
      nodes: value('Nodes'),
      heap: value('JSHeapUsedSize'),
    }
  }
  const once = async () => {
    await openTerminal(page)
    await closeTerminal(page)
  }
  // The first ones download it and warm the page up.
  for (let i = 0; i < 3; i++) await once()
  const first = await measure()
  for (let i = 0; i < 10; i++) await once()
  const last = await measure()
  expect(last.geometries).toBe(first.geometries)
  expect(last.textures).toBe(first.textures)
  // React keeps the last tree it removed, so a few may come and go: far fewer than ten openings.
  expect(last.listeners - first.listeners).toBeLessThan(20)
  expect(last.nodes - first.nodes).toBeLessThan(100)
  expect(last.heap - first.heap).toBeLessThan(3 * 1024 * 1024)
})

// Feature 006 (quickstart 31).
test('ten trips to the black hole and back leave memory as after the first (SC-011)', async ({
  page,
}) => {
  test.setTimeout(300_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await watchRenderers(page)
  await page.goto(PLACE)
  await landed(page)
  const browser = await page.context().newCDPSession(page)
  await browser.send('Performance.enable')
  const to = async (place: string) => {
    await page.keyboard.press('Escape')
    await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'approaching', {
      timeout: 15_000,
    })
    await pickInAutopilot(page, place)
    await expect(page).toHaveURL((url) => url.pathname === place, { timeout: 60_000 })
    await landed(page)
  }
  const trip = async () => {
    await to('/dev/null')
    const field = page.getByRole('dialog').getByRole('textbox')
    await field.fill('an old bug')
    await field.press('Enter')
    await expect(field).toHaveValue('')
    await to(PLACE)
  }
  const measure = async () => {
    await browser.send('HeapProfiler.collectGarbage')
    const { metrics } = await browser.send('Performance.getMetrics')
    const value = (name: string) => metrics.find((metric) => metric.name === name)!.value
    const { count, geometries, textures } = await renderers(page)
    const programs = await page.evaluate(
      () =>
        (
          window as unknown as { __spRenderers: { info: { programs: unknown[] | null } }[] }
        ).__spRenderers.at(-1)!.info.programs?.length,
    )
    return {
      gpu: { count, geometries, textures, programs },
      listeners: value('JSEventListeners'),
      heap: value('JSHeapUsedSize'),
    }
  }
  await trip()
  const first = await measure()
  for (let i = 1; i < 10; i++) await trip()
  const last = await measure()
  expect(first.gpu.programs).toBeGreaterThan(0)
  expect(last.gpu).toEqual(first.gpu)
  expect(last.listeners - first.listeners).toBeLessThan(20)
  expect(last.heap - first.heap).toBeLessThan(3 * 1024 * 1024)
})
