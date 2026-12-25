import type { Page } from '@playwright/test'
import { expect } from './universe.ts'

// Shared by the terminal's specs (feature 005): opening it, running a command, and knowing that it has
// left nothing behind.

export const terminal = (page: Page) => page.getByRole('dialog', { name: 'Terminal' })
/** The one in use: in flight the plain header's button is still there, but inert. */
export const opener = (page: Page) =>
  page.locator(':not([inert]) > nav, .hero, .flight-hud').getByRole('button', { name: 'Terminal' })
/** The terminal's own history step is the current one. */
export const step = (page: Page) =>
  page.evaluate(() => (history.state as { spTerminal?: boolean } | null)?.spTerminal === true)

export async function open(page: Page) {
  await opener(page).click()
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
