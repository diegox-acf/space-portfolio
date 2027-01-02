import { unfoldAutopilot } from './support/flight.ts'
import { createHash } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { inlineScripts } from '../../scripts/finalize-export.ts'
import { sitePages } from '../../src/lib/site-map.ts'
import { choose } from './support/menu.ts'
import { test as universeTest, waitForUniverse } from './support/universe.ts'
import { rememberPlain } from './support/plain.ts'
import { pressShortcut } from './support/terminal.ts'

// contracts/headers.md (research R1, D-045) and FR-026: no cookies, nothing from other domains.
const HOST_HEADERS: Record<string, string> = {
  'content-security-policy': "frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy':
    'camera=(), microphone=(), payment=(), usb=(), geolocation=(self), gyroscope=(self), accelerometer=(self)',
}

/** Collects policy violations: the browser's event and its console message. */
async function watchViolations(page: Page): Promise<string[]> {
  const found: string[] = []
  await page.exposeFunction('__reportViolation', (text: string) => found.push(text))
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const report = (window as unknown as { __reportViolation: (t: string) => void })
        .__reportViolation
      report(`${event.violatedDirective} ${event.blockedURI}`)
    })
  })
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) found.push(message.text())
  })
  return found
}

/** Records every request to another host. */
function watchOtherHosts(page: Page, baseURL: string): string[] {
  const host = new URL(baseURL).host
  const other: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol.startsWith('http') && url.host !== host) other.push(request.url())
  })
  return other
}

test.describe('headers from the host', () => {
  for (const path of ['/', '/about', '/projects/project-1', '/nope']) {
    test(`${path} has every header in contracts/headers.md`, async ({ request }) => {
      const response = await request.get(path)
      const headers = response.headers()
      for (const [key, value] of Object.entries(HOST_HEADERS)) expect(headers[key], key).toBe(value)
    })
  }

  test('scripts under /_next/static are cached for a year', async ({ page, request }) => {
    await page.goto('/')
    const src = await page.locator('script[src^="/_next/static/"]').first().getAttribute('src')
    const response = await request.get(src ?? '')
    expect(response.headers()['cache-control']).toBe('public, max-age=31536000, immutable')
  })
})

/** Waits for the browser to report a violation of this directive, then returns it. */
async function blockedBy(
  page: Page,
  directive: string,
  act: () => Promise<unknown>,
): Promise<string> {
  const event = page.evaluate(
    (d) =>
      new Promise<string>((resolve) => {
        document.addEventListener('securitypolicyviolation', (e) => {
          if (e.effectiveDirective.startsWith(d)) resolve(e.effectiveDirective)
        })
      }),
    directive,
  )
  await act()
  return event
}

// Every exported page, the forwards and the 404 included, as the host sends it.
const EVERY_PAGE = [
  ...sitePages.map((p) => p.path),
  '/projects',
  '/experiments',
  '/extras',
  '/nope',
]

test.describe('policy tag in the page source', () => {
  for (const path of EVERY_PAGE) {
    test(`${path}: comes right after the charset and lists every inline script`, async ({
      request,
    }) => {
      const html = await (await request.get(path, { maxRedirects: 0 })).text()
      const tag = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"\/>/.exec(html)
      expect(tag, 'policy tag').not.toBeNull()
      expect(html.slice(0, tag?.index).endsWith('<meta charSet="utf-8"/>')).toBe(true)
      const listed = new Set(
        ((tag?.[1] ?? '').split('; ').find((d) => d.startsWith('script-src ')) ?? '')
          .split(' ')
          .slice(2),
      )
      const needed = new Set(
        inlineScripts(html).map(
          (s) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`,
        ),
      )
      expect(listed).toEqual(needed)
    })
  }
})

test.describe('page policy', () => {
  // Plain pages: the universe has its own checks below.
  test.beforeEach(({ page }) => rememberPlain(page))

  for (const { path } of sitePages) {
    test(`${path}: the policy is the first thing after the charset, and nothing is blocked`, async ({
      page,
      baseURL,
    }) => {
      const violations = await watchViolations(page)
      const other = watchOtherHosts(page, baseURL ?? '')
      await page.goto(path)
      await page.waitForLoadState('networkidle')

      const head = await page.evaluate(() =>
        [...document.head.children].slice(0, 2).map((el) => el.outerHTML),
      )
      expect(head[0]).toMatch(/<meta charset="utf-8">/i)
      expect(head[1]).toMatch(/http-equiv="Content-Security-Policy"/)
      expect(head[1]).not.toMatch(/unsafe-inline|unsafe-eval/)
      // The page's scripts ran: the boot script marked the page.
      expect(await page.locator('html').getAttribute('data-js')).not.toBeNull()
      expect(violations).toEqual([])
      expect(other).toEqual([])
    })
  }

  test('following links between pages logs no violation', async ({ page, baseURL }) => {
    const violations = await watchViolations(page)
    const other = watchOtherHosts(page, baseURL ?? '')
    await page.goto('/')
    // Map is in the header at every size; the rest is reached from the map.
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Map' }).click()
    await page.waitForURL(/\/system$/)
    await page.locator('main').getByRole('link', { name: 'About' }).click()
    await page.waitForURL(/\/about$/)
    await page.goto('/system')
    await page.locator('main a[href^="/projects/"]').first().click()
    await page.waitForURL(/\/projects\//)
    await page.getByRole('link', { name: /next project/i }).click()
    await page.waitForLoadState('networkidle')
    expect(violations).toEqual([])
    expect(other).toEqual([])
  })

  test('a script added to the page by hand is blocked by the policy and does not run', async ({
    page,
  }) => {
    await page.goto('/')
    const directive = await blockedBy(page, 'script-src', () =>
      page.evaluate(() => {
        const script = document.createElement('script')
        script.textContent = 'window.__injected = true'
        document.body.append(script)
      }),
    )
    expect(directive).toMatch(/^script-src/)
    expect(
      await page.evaluate(() => (window as unknown as { __injected?: boolean }).__injected),
    ).toBeUndefined()
  })

  test('a style attribute added by hand is blocked by the policy', async ({ page }) => {
    await page.goto('/')
    const directive = await blockedBy(page, 'style-src', () =>
      page.evaluate(() => {
        const box = document.createElement('div')
        box.id = 'injected-style'
        box.setAttribute('style', 'color: rgb(1, 2, 3)')
        document.body.append(box)
      }),
    )
    expect(directive).toMatch(/^style-src/)
    expect(
      await page.locator('#injected-style').evaluate((el) => getComputedStyle(el).color),
    ).not.toBe('rgb(1, 2, 3)')
  })
})

test.describe('privacy (FR-026)', () => {
  test('no cookies, no violations and nothing from other sites while using the page', async ({
    page,
    context,
    baseURL,
  }) => {
    const violations = await watchViolations(page)
    const other = watchOtherHosts(page, baseURL ?? '')
    await page.goto('/')
    await page.getByRole('switch', { name: /always reduce motion/i }).check()
    await page.getByRole('switch', { name: /always reduce motion/i }).uncheck()
    await page.goto('/about')
    await page.goto('/nope')
    await page.getByRole('link', { name: /map/i }).first().click()
    await page.waitForURL(/\/system$/)
    expect(await context.cookies()).toEqual([])
    expect(violations).toEqual([])
    expect(other).toEqual([])
  })
})

// Feature 02 (contracts/headers.md › Must hold; FR-029): the universe loading and running, both
// switches and a forced failure log no violation and reach no other host, and leave only the two
// remembered settings in localStorage.
universeTest.describe('the universe journeys', () => {
  universeTest.use({ crashHook: true })

  universeTest(
    'no violation and no other host while it loads, runs, switches and fails',
    async ({ page, baseURL }) => {
      const violations = await watchViolations(page)
      const other = watchOtherHosts(page, baseURL ?? '')
      await page.goto('/')
      await waitForUniverse(page, 'ready')

      await choose(page, 'Plain view')
      await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
      await page.getByRole('button', { name: 'Enter the universe' }).click()
      await waitForUniverse(page, 'ready')

      await page.evaluate(() => Object.assign(window, { __spCrash: true }))
      await waitForUniverse(page, 'failed')
      await expect(page.locator('.failure-notice[role="alert"]')).toBeVisible()

      expect(violations).toEqual([])
      expect(other).toEqual([])
      const keys = await page.evaluate(() => Object.keys(localStorage).sort())
      expect(keys.every((key) => ['sp:motion', 'sp:view'].includes(key))).toBe(true)
      expect(keys).toContain('sp:view')
    },
  )
})

// Feature 003 (research R11): the flight adds no policy change.
universeTest.describe('the flight', () => {
  universeTest.use({ crashHook: true })

  universeTest(
    'no violation and no other host through a launch, a landing, Share, a return and a failure',
    async ({ page, baseURL }) => {
      universeTest.slow()
      const violations = await watchViolations(page)
      const other = watchOtherHosts(page, baseURL ?? '')
      await page.goto('/')
      await waitForUniverse(page, 'ready')
      const hud = page.locator('.flight-hud')
      await page.getByRole('button', { name: /Launch/ }).click()
      await expect(hud).toHaveAttribute('data-journey', 'flying', { timeout: 15_000 })
      // A landing, Share and a take-off, in real time.
      await unfoldAutopilot(page)
      await page.getByRole('menuitem', { name: 'Contact' }).click()
      await expect(hud).toHaveAttribute('data-journey', 'landed', { timeout: 60_000 })
      await page.getByRole('button', { name: 'Share' }).click()
      await page.getByRole('button', { name: 'Take off' }).click()
      await expect(hud).toHaveAttribute('data-journey', 'approaching', { timeout: 30_000 })
      await expect(page).toHaveURL(/\/system$/)
      await page.getByRole('button', { name: 'Observatory' }).click()
      await expect(page.locator('.universe-layer')).toHaveAttribute('data-journey', 'hero', {
        timeout: 15_000,
      })
      await page.getByRole('button', { name: /Launch/ }).click()
      await page.keyboard.press('Escape')
      await expect(hud).toHaveAttribute('data-journey', 'flying', { timeout: 15_000 })
      await page.evaluate(() => Object.assign(window, { __spCrash: true }))
      await waitForUniverse(page, 'failed')

      expect(violations).toEqual([])
      expect(other).toEqual([])
      const keys = await page.evaluate(() => Object.keys(localStorage).sort())
      expect(
        keys.every((key) =>
          ['sp:motion', 'sp:view', 'sp:camera', 'sp:hints', 'sp:last', 'sp:now'].includes(key),
        ),
      ).toBe(true)
    },
  )
})

// Feature 005 (FR-029, SC-007): the terminal adds no policy change, and nothing typed is kept.
universeTest.describe('the terminal', () => {
  universeTest(
    'no violation, no other host and nothing stored through a session',
    async ({ page, context, baseURL }) => {
      const violations = await watchViolations(page)
      const other = watchOtherHosts(page, baseURL ?? '')
      await page.goto('/about')
      const kept = () => page.evaluate(() => Object.entries(localStorage).sort())
      const before = await kept()
      await pressShortcut(page)
      const line = page.getByRole('textbox', { name: 'Command' })
      for (const command of ['help', 'ls', 'cat project-1', 'my secret', 'cat "<b>x</b>"']) {
        await line.fill(command)
        await line.press('Enter')
      }
      await expect(page.locator('.terminal-block').last()).toContainText('<b>x</b>: not found')
      await page.evaluate(() => document.fonts.ready)
      await page.keyboard.press('Escape')
      await expect(page.locator('.terminal')).toHaveCount(0)
      expect(violations).toEqual([])
      expect(other).toEqual([])
      expect(await kept()).toEqual(before)
      expect(await page.evaluate(() => sessionStorage.length)).toBe(0)
      expect(await context.cookies()).toEqual([])
    },
  )
})
