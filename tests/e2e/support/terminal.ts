import type { Page } from '@playwright/test'
import { choose, menuButton } from './menu.ts'
import { expect } from './universe.ts'

// Shared by the terminal's specs (feature 005): opening it, running a command, and knowing that it has
// left nothing behind.

export const terminal = (page: Page) => page.getByRole('dialog', { name: 'Terminal' })
/** Where the focus is before and after: the header's `>_`, which is inert behind a picture, or the menu's
 *  button there (feature 013). */
export const opener = (page: Page) =>
  page.locator(':not([inert]) > nav').getByRole('button', { name: 'Terminal' }).or(menuButton(page))
/** The terminal's own history step is the current one. */
export const step = (page: Page) =>
  page.evaluate(() => (history.state as { spTerminal?: boolean } | null)?.spTerminal === true)

/** The shortcut on a page that has just loaded: its code sets `data-universe` as it starts to listen,
 *  and an earlier press is lost. */
export async function pressShortcut(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-universe', /./, { timeout: 15_000 })
  await page.keyboard.press('Control+Backquote')
}

export async function open(page: Page) {
  await expect(opener(page)).toBeVisible()
  if (await menuButton(page).isVisible()) await choose(page, 'Terminal')
  else await opener(page).click()
  await expect(terminal(page)).toBeVisible()
  expect(await step(page)).toBe(true)
}
export async function expectClosed(page: Page) {
  await expect(terminal(page)).toHaveCount(0)
  await expect.poll(() => step(page)).toBe(false)
  await expect(page.locator('html')).not.toHaveAttribute('data-terminal')
}

export const commandLine = (page: Page) => page.getByRole('textbox', { name: 'Command' })
export const lastBlock = (page: Page) => page.locator('.terminal-block').last()

/** Types a command and Enter, without waiting for what it prints. */
export async function send(page: Page, command: string) {
  await commandLine(page).fill(command)
  await commandLine(page).press('Enter')
}
export async function run(page: Page, command: string) {
  const blocks = await page.locator('.terminal-block').count()
  await send(page, command)
  await expect(page.locator('.terminal-block')).toHaveCount(blocks + 1)
}

/** Steps the paused clock until the console is off and its history step gone. */
export async function poweredOff(page: Page) {
  await expect
    .poll(
      async () => {
        const left = await terminal(page).count()
        if (left) await page.clock.runFor(50)
        return left
      },
      { intervals: [0], timeout: 15_000 },
    )
    .toBe(0)
  await expectClosed(page)
}

/** A command to tap, on a phone. */
export const chip = (page: Page, name: string) =>
  page.getByRole('list', { name: 'Commands' }).getByRole('button', { name, exact: true })

/**
 * Makes `height` px of the page visible, as a phone's keyboard does: Playwright can't open one.
 * The window keeps its size.
 */
export async function showOnly(page: Page, height: number) {
  await page.evaluate((visible) => {
    Object.defineProperty(window.visualViewport!, 'height', { value: visible, configurable: true })
    window.visualViewport!.dispatchEvent(new Event('resize'))
  }, height)
}
