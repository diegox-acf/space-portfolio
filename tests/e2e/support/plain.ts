import type { Page } from '@playwright/test'

/**
 * Remembers plain view before a page loads, so the plain-page specs stay plain on every machine:
 * since feature 004 a place's own address arrives in the universe where the device can run it.
 */
export async function rememberPlain(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
}
