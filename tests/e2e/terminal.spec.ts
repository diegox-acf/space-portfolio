import type { Page } from '@playwright/test'
import { projects } from '../../content/index.ts'
import { destinations } from '../../src/lib/destinations.ts'
import { flightHud, expect, readManifest, test, waitForUniverse } from './support/universe.ts'
import { useWideFonts } from './support/fonts.ts'
import {
  HELD_BACK,
  expectLanded,
  flyPaused,
  landAt,
  pickInAutopilot,
  stepUntilAttr,
} from './support/flight.ts'
import { choose } from './support/menu.ts'
import {
  commandLine,
  expectClosed,
  lastBlock,
  open,
  opener,
  pressShortcut,
  run,
  send,
  step,
  terminal,
} from './support/terminal.ts'

// Feature 005, contracts/overlay.md: opening and closing over every page and scene, and the history
// step that lets Back close it (O1 to O12). Then contracts/shell.md and terminal-dom.md: reading the
// site as text (US1).
test.use({ patient: true })

const layer = (page: Page) => page.locator('.universe-layer')
/** Every way to close it (O7, O8). */
const WAYS: [string, (page: Page) => Promise<unknown>][] = [
  [
    'exit',
    async (page) => {
      await page.getByRole('textbox', { name: 'Command' }).fill('exit')
      await page.keyboard.press('Enter')
    },
  ],
  ['Esc', (page) => page.keyboard.press('Escape')],
  ['Off', (page) => page.getByRole('button', { name: /^OFF/ }).click()],
  ['the shortcut', (page) => page.keyboard.press('Control+Backquote')],
  ['Back', (page) => page.goBack()],
]

test.describe('a reload while it is open (O11)', () => {
  test('on a plain page: closed, the left-over step gone, and one Back leaves', async ({
    page,
  }) => {
    await page.goto('/about')
    await page.goto('/contact')
    await open(page)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectClosed(page)
    await expect(page).toHaveURL(/\/contact$/)
    // The page still works, and it opens again.
    await open(page)
    await page.keyboard.press('Escape')
    await expectClosed(page)
    await page.goBack()
    await expect(page).toHaveURL(/\/about$/)
  })

  test('on a shared link while its 3D loads: the same, and the page stays right', async ({
    page,
  }) => {
    test.slow()
    await page.goto('/about')
    await page.goto('/projects/project-1')
    // Over the page, before or during its 3D: the 3D is given up (O5).
    await pressShortcut(page)
    await expect(terminal(page)).toBeVisible()
    await page.reload()
    await expectClosed(page)
    await expect(page).toHaveURL(/\/projects\/project-1$/)
    await expect(flightHud(page)).toHaveAttribute('data-at', '/projects/project-1', {
      timeout: 60_000,
    })
    await expect(page).toHaveURL(/\/projects\/project-1$/)
  })
})

test('nothing of it is downloaded before the first press, and no 3D on a plain page', async ({
  page,
}) => {
  const files: string[] = []
  const scripts: Promise<string>[] = []
  page.on('response', (response) => {
    const url = response.url()
    if (/\.(js|css|woff2)$/.test(url)) files.push(url)
    if (/\.js$/.test(url)) scripts.push(response.text())
  })
  await page.goto('/colophon')
  await page.waitForLoadState('networkidle')
  expect(files.filter((url) => /vt323/i.test(url))).toEqual([])
  const terminals = async () =>
    (await Promise.all(scripts)).filter((code) => code.includes('sp:terminal-entry')).length
  expect(scripts.length).toBeGreaterThan(0)
  expect(await terminals()).toBe(0)
  const before = files.length
  await open(page)
  await expect.poll(() => files.some((url) => /vt323.*woff2$/i.test(url))).toBe(true)
  await expect.poll(terminals).toBe(1)
  const added = files.slice(before)
  expect(added.every((url) => new URL(url).origin === new URL(page.url()).origin)).toBe(true)
  await expect(page.locator('canvas')).toHaveCount(0)
})

test.describe('over a plain page', () => {
  for (const [name, close] of WAYS)
    test(`${name} leaves the page, its scroll and the focus as they were`, async ({ page }) => {
      await page.goto('/about')
      await page.goto('/experience')
      const title = await page.title()
      await page.evaluate(() => window.scrollTo({ top: 20, behavior: 'instant' }))
      // The scroll gives up the 3D behind the page, so this joins the header and moves `>_`. Pressed
      // meanwhile, Playwright tries again from another scroll place.
      await expect(page.getByRole('button', { name: 'Enter the universe' })).toBeVisible()
      const entries = await page.evaluate(() => history.length)
      await open(page)
      expect(await page.evaluate(() => history.length)).toBe(entries + 1)
      // Pressing the button may have scrolled it into view.
      const place = await page.evaluate(() => window.scrollY)
      expect(place).toBeGreaterThan(0)
      await close(page)
      await expectClosed(page)
      await expect(page).toHaveURL(/\/experience$/)
      await expect(page).toHaveTitle(title)
      expect(await page.evaluate(() => window.scrollY)).toBe(place)
      await expect(opener(page)).toBeFocused()
      expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBeNull()
      await page.goBack()
      await expect(page).toHaveURL(/\/about$/)
    })

  test('Forward does nothing afterwards (O10)', async ({ page }) => {
    await page.goto('/about')
    await open(page)
    await page.goBack()
    await expectClosed(page)
    await page.evaluate(() => history.forward())
    await page.waitForTimeout(500)
    await expectClosed(page)
    await expect(page).toHaveURL(/\/about$/)
  })

  test('closed and opened again at once: one step only', async ({ page }) => {
    await page.goto('/about')
    await page.goto('/contact')
    await open(page)
    await page.keyboard.press('Control+Backquote')
    await page.keyboard.press('Control+Backquote')
    await expect(terminal(page)).toHaveAttribute('data-phase', 'open')
    expect(await step(page)).toBe(true)
    await page.keyboard.press('Escape')
    await expectClosed(page)
    await page.goBack()
    await expect(page).toHaveURL(/\/about$/)
  })

  test('with a scrollbar on show, the page behind does not shift (D-112)', async ({
    playwright,
    baseURL,
    isMobile,
  }) => {
    test.skip(isMobile, 'a phone draws its scrollbar over the page')
    // Headless Chromium hides scrollbars, and then there is nothing to shift.
    const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] })
    const page = await browser.newPage({ baseURL })
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    await page.goto('/experience')
    await expect(page.getByRole('button', { name: 'Enter the universe' })).toBeVisible()
    const width = () => page.evaluate(() => document.querySelector('main')!.clientWidth)
    const before = await width()
    expect(await page.evaluate(() => innerWidth - document.documentElement.clientWidth)).not.toBe(0)
    await page.keyboard.press('Control+Backquote')
    await expect(terminal(page)).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-terminal', 'scrollbar')
    expect(await width()).toBe(before)
    await browser.close()
  })

  test('the page behind neither scrolls nor shifts (D-112)', async ({ page, isMobile, touch }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    await page.goto('/experience')
    // The header is complete, so nothing else can move the page.
    await expect(page.getByRole('button', { name: 'Enter the universe' })).toBeVisible()
    await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }))
    const place = () =>
      page.evaluate(() => {
        const box = document.querySelector('main')!.getBoundingClientRect()
        return { x: box.x, y: box.y, width: box.width }
      })
    expect(await page.evaluate(() => window.scrollY)).toBe(300)
    const before = await place()
    await page.keyboard.press('Control+Backquote')
    await expect(terminal(page)).toBeVisible()
    expect(await place()).toEqual(before)
    if (!isMobile) {
      await page.mouse.move(20, 20)
      await page.mouse.wheel(0, 600)
    } else {
      const swipe = [500, 400, 300, 200].map((y) => ({ x: 200, y }))
      await touch.start([swipe[0]!])
      for (const point of swipe.slice(1)) await touch.move([point])
      await touch.end()
    }
    await page.keyboard.press('PageDown')
    await page.waitForTimeout(300)
    expect(await place()).toEqual(before)
    await page.keyboard.press('Escape')
    await expectClosed(page)
    expect(await place()).toEqual(before)
  })

  test('"Enter the universe" joins the header without a second row', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    await page.goto('/about')
    const enter = page.getByRole('button', { name: 'Enter the universe' })
    await expect(enter).toBeVisible()
    const fits = async (widths: number[], fonts: string) => {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 800 })
        const rows = [enter, opener(page), page.locator('.home-link')].map(async (item) => {
          const box = (await item.boundingBox())!
          return Math.round(box.y + box.height / 2)
        })
        expect(new Set(await Promise.all(rows)).size, `rows at ${width} px, ${fonts}`).toBe(1)
        const label = (await enter.innerText()).trim()
        if (width >= 900) expect(label).toBe('Enter the universe')
      }
    }
    // Both sides of every width where the header changes.
    const widths = [320, 359, 360, 412, 759, 760, 768, 899, 900, 1280]
    await fits(widths, 'own fonts')
    await useWideFonts(page)
    await fits(widths, 'wide fonts')
  })

  test('the button fits the header at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/about')
    await expect(opener(page)).toBeInViewport()
    const wide = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(wide).toBeLessThanOrEqual(320)
  })
})

test.describe('over the hero', () => {
  test('opens, holds the picture still, and closes with the focus back', async ({ page }) => {
    test.slow()
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
    // The name is being pulled in: that takes 3.5 s, so a picture that goes on is past it by the end.
    const hero = page.locator('.hero')
    await expect(hero).toHaveAttribute('data-phase', 'pull', { timeout: 30_000 })
    await open(page)
    await expect(page).toHaveURL(/\/$/)
    await page.waitForTimeout(4500)
    await expect(hero).toHaveAttribute('data-phase', 'pull')
    await page.goBack()
    await expectClosed(page)
    await expect(layer(page)).toHaveAttribute('data-journey', 'hero')
    await expect(opener(page)).toBeFocused()
    await expect(hero).not.toHaveAttribute('data-phase', 'pull', { timeout: 30_000 })
  })

  test('every way of closing leaves the hero as it was (SC-005)', async ({ page }) => {
    test.slow()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
    for (const [, close] of WAYS) {
      await open(page)
      await close(page)
      await expectClosed(page)
      await expect(page).toHaveURL(/\/$/)
      await expect(layer(page)).toHaveAttribute('data-journey', 'hero')
      await expect(opener(page)).toBeFocused()
    }
  })

  test('nothing during the loading screen or a warp, then or later (O4)', async ({ page }) => {
    test.slow()
    let slow = true
    await page.route('**/_next/static/chunks/**', async (route) => {
      if (slow) await new Promise((done) => setTimeout(done, 1000))
      await route.continue()
    })
    await page.goto('/')
    await waitForUniverse(page, 'loading')
    await page.keyboard.press('Control+Backquote')
    slow = false
    await waitForUniverse(page, 'ready')
    await page.getByRole('button', { name: 'Launch' }).click()
    await expect(layer(page)).toHaveAttribute('data-journey', 'warping')
    await page.keyboard.press('Control+Backquote')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
    await expect(terminal(page)).toHaveCount(0)
    expect(await step(page)).toBe(false)
  })
})

test.describe('in flight', () => {
  const fly = async (page: Page) => {
    await page.goto('/system')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
  }

  test('the backtick alone opens it, the ship waits, and Back only closes it (O3, O8)', async ({
    page,
    three,
  }) => {
    test.slow()
    await fly(page)
    await page.locator('#flight-area').focus()
    await page.keyboard.press('Backquote')
    await expect(terminal(page)).toBeVisible()
    // Inside, the same key types.
    const line = page.getByRole('textbox', { name: 'Command' })
    await line.focus()
    await expect(line).toHaveValue('')
    await page.keyboard.press('Backquote')
    await expect(line).toHaveValue('`')
    const before = (await three.transform('ship'))!
    await page.keyboard.press('KeyW')
    await page.waitForTimeout(800)
    expect((await three.transform('ship'))!).toEqual(before)
    await page.goBack()
    await expectClosed(page)
    await expect(page).toHaveURL(/\/system$/)
    await expect(flightHud(page)).toHaveAttribute('data-journey', /flying|approaching/)
    await expect(page.locator('#flight-area')).toBeFocused()
  })

  test('an autopilot flight waits and then goes on', async ({ page, three }) => {
    test.slow()
    await fly(page)
    // Far away and with motion, so the flight takes seconds: reduced motion lands almost at once.
    const far = destinations.filter((d) => d.group === 'Projects').at(-1)!.id
    await pickInAutopilot(page, far)
    await open(page)
    await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'closed')
    // The frame that was under way may still be drawn.
    await page.waitForTimeout(500)
    const ship = await three.transform('ship')
    expect(ship).not.toBeNull()
    await page.waitForTimeout(1500)
    expect(await three.transform('ship')).toEqual(ship)
    await expect(flightHud(page)).toHaveAttribute('data-target', far)
    await page.keyboard.press('Escape')
    await expectClosed(page)
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: 90_000 })
  })

  test('nothing during a landing or a take-off, then or later (O4)', async ({ page }) => {
    test.slow()
    await flyPaused(page)
    await pickInAutopilot(page, '/contact')
    await stepUntilAttr(page, 'data-journey', 'landing')
    await page.keyboard.press('Control+Backquote')
    await expectLanded(page, '/contact')
    await expect(terminal(page)).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'takingOff')
    await page.keyboard.press('Control+Backquote')
    await stepUntilAttr(page, 'data-journey', /flying|approaching/)
    await page.clock.runFor(1000)
    await expect(terminal(page)).toHaveCount(0)
    expect(await step(page)).toBe(false)
  })

  test('a press on its housing, then Esc: only the terminal closes', async ({ page }) => {
    test.slow()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await fly(page)
    await landAt(page, '/contact')
    await open(page)
    await page.locator('.terminal-panel').click({ position: { x: 4, y: 4 } })
    // The keys still belong to the terminal.
    expect(await page.evaluate(() => document.activeElement?.closest('.terminal') !== null)).toBe(
      true,
    )
    await page.keyboard.press('Escape')
    await expectClosed(page)
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed')
    await expect(page.locator('.land-card')).toBeVisible()
    await expect(page).toHaveURL(/\/contact$/)
  })

  test('every way of closing gives an open card back as it was (FR-003, SC-005)', async ({
    page,
  }) => {
    test.slow()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // Low enough for the card to scroll.
    const { width } = page.viewportSize()!
    await page.setViewportSize({ width, height: 600 })
    await fly(page)
    await landAt(page, '/experience')
    const tab = page.getByRole('tab').nth(1)
    await tab.click()
    const scroll = page.locator('.land-scroll')
    const place = () => scroll.evaluate((element) => element.scrollTop)
    await scroll.evaluate((element) => element.scrollTo({ top: 120, behavior: 'instant' }))
    const before = await place()
    expect(before).toBeGreaterThan(0)
    for (const [name, close] of WAYS) {
      await open(page)
      await close(page)
      await expectClosed(page)
      await expect(page).toHaveURL(/\/experience$/)
      await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed')
      await expect(tab).toBeVisible()
      await expect(tab).toHaveAttribute('aria-selected', 'true')
      expect(await place(), name).toBe(before)
    }
  })

  test('over a card: it steps aside and comes back; Back twice then takes off (O9)', async ({
    page,
  }) => {
    test.slow()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await fly(page)
    await landAt(page, '/contact')
    const card = page.locator('.land-card')
    await choose(page, 'Terminal')
    await expect(terminal(page)).toBeVisible()
    await expect(card).toBeHidden()
    await page.keyboard.press('Escape')
    await expectClosed(page)
    await expect(card).toBeVisible()
    expect(await card.evaluate((element) => element.contains(document.activeElement))).toBe(true)
    await expect(page).toHaveURL(/\/contact$/)
    await choose(page, 'Terminal')
    await expect(terminal(page)).toBeVisible()
    await page.evaluate(() => {
      history.back()
      setTimeout(() => history.back(), 60)
    })
    await expect(terminal(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/system$/, { timeout: 60_000 })
  })
})

test('a shared link whose 3D is loading: it stays plain (O5)', async ({ page, request }) => {
  // The 3D waits until the terminal has been opened and closed.
  const manifest = await readManifest(request)
  let letThrough = () => {}
  const held = new Promise<void>((done) => (letThrough = done))
  await page.route(
    (url) => manifest.files.some((file) => file.path === url.pathname),
    async (route) => {
      await held
      await route.continue().catch(() => {})
    },
  )
  await page.goto('/projects/project-1')
  await expect(page.locator('html')).toHaveAttribute('data-universe', /checking|loading/)
  await page.keyboard.press('Control+Backquote')
  await expect(terminal(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expectClosed(page)
  letThrough()
  await expect(page.getByRole('button', { name: 'Enter the universe' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
})

test.describe('its files don’t arrive', () => {
  test.use({ allowedConsoleErrors: [HELD_BACK] })

  test('a notice with the map; the next press tries again (quickstart 22)', async ({ page }) => {
    await page.goto('/about')
    const chunks = '**/_next/static/chunks/*.js'
    await page.route(chunks, async (route) => {
      const response = await route.fetch()
      if ((await response.text()).includes('sp:terminal-entry')) await route.abort()
      else await route.fulfill({ response })
    })
    await opener(page).click()
    const notice = page.getByRole('alert').filter({ hasText: 'The terminal didn’t load' })
    await expect(notice).toBeVisible()
    await expect(notice.getByRole('link', { name: 'Open the map' })).toHaveAttribute(
      'href',
      '/system',
    )
    expect(await step(page)).toBe(false)
    await page.unroute(chunks)
    await open(page)
    await expect(notice).toHaveCount(0)
  })
})

const output = (page: Page) => page.getByRole('log', { name: 'Output' })
const more = (page: Page) => page.locator('.terminal-more')

/** Open over a plain page, with the boot log over. */
async function ready(page: Page, path = '/colophon') {
  await page.goto(path)
  await open(page)
  await page.keyboard.press('Shift')
  await expect(terminal(page)).not.toHaveAttribute('data-booting')
  // Until it has come on, everything measures smaller.
  await expect(terminal(page)).toHaveAttribute('data-entered')
}

test.describe('the first opening', () => {
  test('takes typing within 1.5 s, and within 1 s later (SC-001)', async ({ page, isMobile }) => {
    test.skip(isMobile || Boolean(process.env.CI), 'the time is for the test laptop')
    await page.goto('/colophon')
    await page.waitForLoadState('networkidle')
    for (const limit of [1500, 1000]) {
      const started = Date.now()
      await opener(page).click()
      await expect(commandLine(page)).toBeFocused()
      expect(Date.now() - started).toBeLessThan(limit)
      await page.keyboard.press('Escape')
      await expectClosed(page)
    }
  })

  test('the boot log plays once, within 4 s (quickstart 8)', async ({ page }) => {
    await page.goto('/colophon')
    await open(page)
    await expect(terminal(page)).toHaveAttribute('data-booting', 'true')
    await expect(terminal(page)).not.toHaveAttribute('data-booting', { timeout: 5000 })
    await expect(output(page)).toContainText('LOADING UNIVERSE.......... OK')
    await expect(output(page).getByText('SOFTWARE DEVELOPER')).toBeInViewport()
    await page.keyboard.press('Escape')
    await expectClosed(page)
    await open(page)
    await expect(terminal(page)).not.toHaveAttribute('data-booting')
    await expect(page.locator('.terminal-block')).toHaveCount(1)
  })

  test('typing at once finishes the log and loses nothing (quickstart 8)', async ({ page }) => {
    await page.goto('/colophon')
    await open(page)
    await commandLine(page).focus()
    await page.keyboard.type('ls')
    await expect(terminal(page)).not.toHaveAttribute('data-booting')
    await expect(commandLine(page)).toHaveValue('ls')
    await page.keyboard.press('Enter')
    await expect(lastBlock(page)).toContainText('projects/')
  })
})

test.describe('reading the site', () => {
  test('ls, cd and cat, by typing and by pressing names (quickstart 9)', async ({ page }) => {
    await ready(page)
    await run(page, 'ls')
    await lastBlock(page).getByRole('button', { name: 'projects/' }).click()
    await expect(terminal(page)).toHaveAttribute('data-cwd', '/projects')
    await run(page, 'ls')
    await expect(lastBlock(page).getByRole('button')).toHaveCount(projects.length)
    await lastBlock(page).getByRole('button', { name: projects[0]!.slug }).click()
    await expect(lastBlock(page)).toContainText(projects[0]!.role)
    await run(page, 'cat ../about')
    await expect(lastBlock(page)).toContainText('the sun')
  })

  test('a long text starts at its first line, and MORE goes on to its end', async ({ page }) => {
    await ready(page)
    await run(page, 'cat experience')
    const inside = (name: string) =>
      lastBlock(page)
        .locator('p')
        [name as 'first' | 'last']()
        .evaluate((element) => {
          const box = element.getBoundingClientRect()
          const screen = element.closest('.terminal-output')!.getBoundingClientRect()
          return box.top >= screen.top - 1 && box.bottom <= screen.bottom + 1
        })
    expect(await inside('first')).toBe(true)
    await expect(more(page)).toHaveAttribute('data-on', 'true')
    await commandLine(page).focus()
    for (let i = 0; i < 60 && (await more(page).getAttribute('data-on')) === 'true'; i++)
      await page.keyboard.press(i % 2 ? 'Space' : 'PageDown')
    await expect(more(page)).toHaveAttribute('data-on', 'false')
    expect(await inside('last')).toBe(true)
    await expect(commandLine(page)).toHaveValue('')
  })

  test('another size keeps the text, the line and the place being read', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a window that changes size')
    await ready(page)
    await run(page, 'cat experience')
    await page.keyboard.press('PageDown')
    await commandLine(page).fill('cat pro')
    /** The first line on the screen. */
    const reading = () =>
      output(page).evaluate((element) => {
        const { top } = element.getBoundingClientRect()
        const lines = [...element.querySelectorAll('.terminal-block:last-child p')]
        return lines.findIndex((line) => line.getBoundingClientRect().bottom > top + 2)
      })
    const before = await reading()
    expect(before).toBeGreaterThan(0)
    for (const width of [900, 600, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      await expect.poll(reading, `${width} px wide`).toBe(before)
      await expect(commandLine(page)).toHaveValue('cat pro')
      await expect(commandLine(page)).toBeFocused()
    }
  })

  test('a laptop shows 16 lines of 80 characters (SC-006)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the laptop layout')
    await ready(page)
    await page.evaluate(() => document.fonts.ready)
    const fits = await output(page).evaluate((element) => {
      const probe = document.querySelector('.terminal-probe')!.getBoundingClientRect()
      const letters = document.querySelector('.terminal-probe')!.textContent!.length
      return {
        lines: Math.floor(element.clientHeight / parseFloat(getComputedStyle(element).lineHeight)),
        columns: Math.floor(element.clientWidth / (probe.width / letters)),
      }
    })
    expect(fits.lines).toBeGreaterThanOrEqual(16)
    expect(fits.columns).toBeGreaterThanOrEqual(80)
  })

  test('nothing scrolls sideways, at any width', async ({ page }) => {
    await ready(page)
    for (const command of ['help', 'ls projects', 'cat project-1', 'colophon', 'x'.repeat(200)])
      await run(page, command)
    for (const width of [1280, 760, 412, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const wide = await page
        .locator('.terminal, .terminal-console, .terminal-output')
        .evaluateAll((all) => all.filter((el) => el.scrollWidth > el.clientWidth).length)
      expect(wide, `${width} px`).toBe(0)
    }
  })
})

test('with motion on, the narrow layout is there on every opening', async ({ page }) => {
  // Under 48 columns.
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await ready(page)
  await page.keyboard.press('Escape')
  await expectClosed(page)
  // The font is here now, so nothing measures again after the power-on.
  await open(page)
  await expect(terminal(page)).toHaveAttribute('data-entered')
  await run(page, 'ls')
  const rows = lastBlock(page).locator('.terminal-row')
  await expect(rows.first()).toHaveAttribute('data-narrow', 'true')
})

test('with reduced motion it only fades, within 250 ms (FR-022, SC-009)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/colophon')
  // Every animation of the console, from its first frame until it is gone.
  await page.evaluate(() => {
    const seen = new Map<string, number>()
    Object.assign(window, { __spPlayed: seen })
    document.addEventListener(
      'animationstart',
      (event) => {
        const target = event.target as Element
        if (!target.closest('.terminal')) return
        for (const animation of target.getAnimations()) {
          const { duration, delay } = animation.effect!.getComputedTiming()
          const name = (animation as CSSAnimation).animationName
          seen.set(name, Number(duration) + Number(delay))
        }
      },
      true,
    )
  })
  await open(page)
  await expect(terminal(page)).toHaveAttribute('data-entered')
  await page.keyboard.press('Escape')
  await expectClosed(page)
  const played = await page.evaluate(() => [
    ...(window as unknown as { __spPlayed: Map<string, number> }).__spPlayed,
  ])
  expect(played.length).toBeGreaterThan(0)
  for (const [name, length] of played) {
    expect(name).toMatch(/fade/)
    expect(length, name).toBeLessThanOrEqual(250)
  }
})

test('reduced motion switched while it is open plays nothing again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await ready(page)
  await expect(terminal(page)).toHaveAttribute('data-entered')
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    await page.emulateMedia({ reducedMotion })
    const running = await page
      .locator('.terminal')
      .evaluate((el) => el.getAnimations({ subtree: true }).length)
    expect(running, reducedMotion).toBe(0)
  }
})

test.describe('typing', () => {
  test('is only ever text, cut at 200 characters (quickstart 19)', async ({ page }) => {
    await ready(page)
    await run(page, 'cat "<img src=x onerror=alert(1)>"')
    await expect(lastBlock(page)).toContainText('<img src=x onerror=alert(1)>: not found')
    await expect(output(page).locator('img')).toHaveCount(0)
    await run(page, 'WHOAMI')
    await expect(lastBlock(page)).toContainText('Diego Adrian Charca Flores')
    await run(page, 'cat “about”')
    await expect(lastBlock(page)).toContainText('the sun')
    await commandLine(page).focus()
    await page.keyboard.insertText('a'.repeat(300))
    expect((await commandLine(page).inputValue()).length).toBe(200)
  })

  test('asks the network for nothing (quickstart 25, SC-007)', async ({ page }) => {
    await ready(page)
    await page.waitForLoadState('networkidle')
    const asked: string[] = []
    page.on('request', (request) => asked.push(request.url()))
    for (const command of ['ls', 'cat project-1', 'cat contact', 'cd extras', 'nope', 'history'])
      await run(page, command)
    await commandLine(page).pressSequentially('half a line')
    await page.waitForTimeout(500)
    expect(asked).toEqual([])
  })

  test('history, lamps and switches (quickstart 26)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the panel is on the laptop')
    await ready(page)
    for (const command of ['ls', 'date', 'whoami']) await run(page, command)
    await commandLine(page).pressSequentially('ca')
    const address = page.locator('.terminal-lamps[data-name="ADDRESS"]')
    const data = page.locator('.terminal-lamps[data-name="DATA"]')
    await expect(address).toHaveAttribute('data-bits', '000000000011')
    await expect(data).toHaveAttribute('data-bits', '01100001')
    for (const command of ['whoami', 'date', 'ls']) {
      await page.keyboard.press('ArrowUp')
      await expect(commandLine(page)).toHaveValue(command)
    }
    await expect(address).toHaveAttribute('data-bits', '000000000000')
    for (const command of ['date', 'whoami', 'ca', 'ca']) {
      await page.keyboard.press('ArrowDown')
      await expect(commandLine(page)).toHaveValue(command)
    }
  })
})

test.describe('the fun commands (quickstart 17, 18, 20)', () => {
  const disk = (page: Page) => lastBlock(page).locator('pre')
  /** The disk's next picture, or the same one a moment later. */
  const turned = async (page: Page, wait = 600) => {
    const before = await disk(page).textContent()
    await page.waitForTimeout(wait)
    return (await disk(page).textContent()) !== before
  }

  test('plot turns for six seconds, whole on the screen', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await ready(page)
    await expect(terminal(page)).toHaveAttribute('data-entered')
    await run(page, 'plot')
    expect(await turned(page)).toBe(true)
    const sizes = await disk(page).evaluate((el) => [el.scrollWidth, el.clientWidth])
    expect(sizes[0]).toBeLessThanOrEqual(sizes[1]!)
    await expect(disk(page)).toBeInViewport({ ratio: 1 })
    await expect.poll(() => turned(page), { timeout: 15_000 }).toBe(false)
  })

  test('a key stops it at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await ready(page)
    await run(page, 'plot')
    expect(await turned(page)).toBe(true)
    await commandLine(page).press('l')
    expect(await turned(page)).toBe(false)
    await expect(commandLine(page)).toHaveValue('l')
  })

  test('the panic ends with nice try, and nothing is gone', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await ready(page)
    const url = page.url()
    await run(page, 'rm -rf /')
    await expect(lastBlock(page)).toContainText('PANIC')
    await expect(lastBlock(page)).toContainText('nice try.', { timeout: 5000 })
    await run(page, 'ls')
    await expect(lastBlock(page)).toContainText('projects/')
    expect(page.url()).toBe(url)
  })

  // Feature 006, terminal.md; quickstart 26 and 28.
  for (const reduce of [false, true])
    test(`echo into the void: eaten between its two lines${reduce ? ', still under reduced motion' : ''}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' })
      await ready(page)
      await run(page, 'echo "my old bug" > /dev/null')
      const drawing = lastBlock(page).locator('.terminal-drawing')
      await expect(drawing).toHaveAttribute('aria-hidden', 'true')
      await expect(drawing.locator('pre')).toBeInViewport({ ratio: 1 })
      const sizes = await drawing
        .locator('pre')
        .evaluate((el) => [el.scrollWidth, el.clientWidth] as const)
      expect(sizes[0]).toBeLessThanOrEqual(sizes[1])
      await expect(drawing).toHaveCount(0, { timeout: 8000 })
      await expect(lastBlock(page)).toContainText('[ok] 0 bytes kept')
      await expect(lastBlock(page)).toBeInViewport({ ratio: 1 })

      // A key ends it at once, and is typed.
      await run(page, 'echo "another one" > /dev/null')
      await commandLine(page).press('l')
      await expect(drawing).toHaveCount(0)
      await expect(lastBlock(page)).toContainText('[ok] 0 bytes kept')
      await expect(commandLine(page)).toHaveValue('l')
    })

  test('patch, echo, sudo and reboot', async ({ page }) => {
    await ready(page)
    await run(page, 'patch')
    await expect(lastBlock(page)).toContainText('SOFTWARE DEVELOPER')
    await run(page, 'echo "my bug" > /dev/null')
    await expect(lastBlock(page)).toContainText('[ok] 0 bytes kept')
    await run(page, 'sudo make me a sandwich')
    await expect(lastBlock(page)).toContainText('This incident will be reported.')
    await send(page, 'reboot')
    await expect(page.locator('.terminal-block')).toHaveCount(1)
    await expect(lastBlock(page)).toContainText('MONITOR')
  })

  test('Tab completes, lists, and on an empty line moves the focus', async ({ page }) => {
    await ready(page)
    const line = commandLine(page)
    await line.focus()
    await page.keyboard.type('cat pro')
    await page.keyboard.press('Tab')
    await expect(line).toHaveValue('cat projects/')
    await line.fill('open expe')
    await page.keyboard.press('Tab')
    await expect(line).toHaveValue('open experi')
    await page.keyboard.press('Tab')
    await expect(lastBlock(page)).toContainText('experience  experiments/')
    await expect(line).toBeFocused()
    await line.fill('')
    await page.keyboard.press('Tab')
    await expect(line).not.toBeFocused()
    await line.focus()
    await page.keyboard.type('ls')
    await page.keyboard.press('Shift+Tab')
    await expect(line).not.toBeFocused()
    await expect(line).toHaveValue('ls')
  })

  test('with reduced motion the disk is still and the panic whole', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await ready(page)
    await run(page, 'plot')
    expect(await turned(page)).toBe(false)
    await run(page, 'rm -rf /')
    expect(await lastBlock(page).textContent()).toContain('nice try.')
    await send(page, 'reboot')
    // The text from before is gone.
    await expect(page.locator('.terminal-block')).toHaveCount(1)
    // At once: a little later it would be whole anyway.
    expect(await output(page).textContent()).toContain('TYPE help')
    expect(await terminal(page).getAttribute('data-booting')).toBeNull()
  })

  test('at 320 px the drawings fit (quickstart 16)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await ready(page)
    await expect(terminal(page)).toHaveAttribute('data-entered')
    for (const command of ['plot', 'patch']) {
      await run(page, command)
      const [all, seen] = await disk(page).evaluate((el) => [el.scrollWidth, el.clientWidth])
      expect(all, command).toBeLessThanOrEqual(seen!)
    }
  })
})

test('with more space between letters, words and lines nothing is cut off (WCAG 1.4.12)', async ({
  page,
}) => {
  await ready(page)
  // The site's own policy refuses a style tag.
  await page.evaluate(() => {
    const spaced = new CSSStyleSheet()
    spaced.replaceSync(
      '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }',
    )
    document.adoptedStyleSheets = [spaced]
  })
  for (const command of ['help', 'cat experience']) {
    await run(page, command)
    const [all, seen] = await output(page).evaluate((el) => [el.scrollWidth, el.clientWidth])
    expect(all, command).toBeLessThanOrEqual(seen!)
  }
  await expect(page.getByRole('textbox', { name: 'Command' })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: /^OFF/ })).toBeInViewport({ ratio: 1 })
})

test('what assistive technology gets (quickstart 27)', async ({ page }) => {
  await ready(page)
  await expect(terminal(page)).toHaveAccessibleDescription(/Type help for commands/)
  await run(page, 'whoami')
  await run(page, 'ls dev')
  await expect(terminal(page)).toMatchAriaSnapshot(`
    - dialog "Terminal":
      - paragraph: /Type help for commands/
      - log "Output":
        - paragraph: whoami
        - paragraph: Diego Adrian Charca Flores
        - paragraph: Diegox
        - paragraph: /Software developer/
        - paragraph: ls dev
        - paragraph:
          - button "null"
          - text: /black hole/
      - textbox "Command"
      - button /OFF.*turn off the terminal/
  `)
})

test.describe('without its font', () => {
  test.use({ allowedConsoleErrors: [HELD_BACK] })

  test('it works in the system monospace (quickstart 22)', async ({ page }) => {
    await page.route('**/*.woff2', (route) => route.abort())
    await ready(page)
    await run(page, 'ls')
    await lastBlock(page).getByRole('button', { name: 'about' }).click()
    await expect(lastBlock(page)).toContainText('the sun')
  })
})
